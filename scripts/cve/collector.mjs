import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { cveDatasetSchema } from "../../src/schemas/cve.ts";

export const NVD_CVE_URL = "https://services.nvd.nist.gov/rest/json/cves/2.0";
export const CISA_KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";
export const EPSS_URL = "https://api.first.org/data/v1/epss";
export const LOOKBACK_DAYS = 30;
export const MAX_NVD_RECORDS = 500;
const NVD_TAIL_FETCH_RECORDS = MAX_NVD_RECORDS * 2;
const HTTP_TIMEOUT_MS = 30_000;
const MAX_ATTEMPTS = 3;
const MIN_NVD_INTERVAL_MS = 6_100;

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function requestJson(url, { fetchImpl, sleep = delay, attempts = MAX_ATTEMPTS, minIntervalMs = 0, previousRequestAt = 0 } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const waitMs = Math.max(0, minIntervalMs - (Date.now() - previousRequestAt));
    if (waitMs > 0) await sleep(waitMs);
    try {
      const response = await fetchImpl(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(HTTP_TIMEOUT_MS) });
      if (!response.ok) {
        const retryAfter = Number(response.headers.get("retry-after"));
        const retryable = response.status === 429 || response.status >= 500;
        if (retryable && attempt < attempts) {
          await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1_000, 30_000) : attempt * 2_000);
          continue;
        }
        throw new Error(`HTTP ${response.status} for ${new URL(url).origin}${new URL(url).pathname}`);
      }
      return { data: await response.json(), requestedAt: Date.now() };
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await sleep(attempt * 1_000);
    }
  }
  throw new Error(`Request failed after ${attempts} attempts: ${lastError?.message ?? "unknown error"}`, { cause: lastError });
}

function isIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function cleanText(value) {
  return typeof value === "string" ? value.replace(/\s+/gu, " ").trim() : "";
}

function parseCpe(criteria) {
  if (typeof criteria !== "string") return undefined;
  const parts = criteria.split(":");
  if (parts.length < 6 || parts[0] !== "cpe" || parts[1] !== "2.3") return undefined;
  const vendor = parts[3].replaceAll("_", " ");
  const product = parts[4].replaceAll("_", " ");
  if (!vendor || vendor === "*" || !product || product === "*") return undefined;
  return { vendor, product, version: parts[5] };
}

function walkCpeNodes(nodes, output) {
  if (!Array.isArray(nodes)) return;
  for (const node of nodes) {
    for (const match of node.cpeMatch ?? []) {
      const item = parseCpe(match.criteria);
      if (!item) continue;
      const key = `${item.vendor}\u0000${item.product}`;
      const product = output.get(key) ?? { vendor: item.vendor, product: item.product, versions: new Set() };
      if (item.version && item.version !== "*" && item.version !== "-") product.versions.add(item.version);
      for (const [field, symbol] of [["versionStartIncluding", ">="], ["versionStartExcluding", ">"], ["versionEndIncluding", "<="], ["versionEndExcluding", "<"]]) {
        if (typeof match[field] === "string") product.versions.add(`${symbol} ${match[field]}`);
      }
      output.set(key, product);
    }
    walkCpeNodes(node.nodes, output);
  }
}

function chooseCvss(cve) {
  const candidates = [
    ["4.0", cve.metrics?.cvssMetricV40],
    ["3.1", cve.metrics?.cvssMetricV31],
    ["3.0", cve.metrics?.cvssMetricV30],
    ["2.0", cve.metrics?.cvssMetricV2],
  ];
  for (const [version, metrics] of candidates) {
    const metric = Array.isArray(metrics) ? metrics.find((item) => item.type === "Primary") ?? metrics[0] : undefined;
    const score = metric?.cvssData?.baseScore;
    if (typeof score === "number" && Number.isFinite(score)) {
      return {
        version,
        score,
        ...(cleanText(metric.cvssData.baseSeverity ?? metric.baseSeverity) ? { severity: cleanText(metric.cvssData.baseSeverity ?? metric.baseSeverity).toUpperCase() } : {}),
        ...(cleanText(metric.cvssData.vectorString) ? { vector: cleanText(metric.cvssData.vectorString) } : {}),
      };
    }
  }
  return undefined;
}

export function normalizeNvdRecord(entry) {
  const cve = entry?.cve;
  const id = cve?.id;
  if (typeof id !== "string" || !/^CVE-\d{4}-\d{4,}$/u.test(id)) throw new Error("NVD returned a CVE record with an invalid identifier.");
  const descriptions = Array.isArray(cve.descriptions) ? cve.descriptions : [];
  const description = cleanText(descriptions.find((item) => item.lang === "en")?.value ?? descriptions[0]?.value);
  const affectedProducts = new Map();
  walkCpeNodes(cve.configurations?.flatMap((configuration) => configuration.nodes ?? []), affectedProducts);
  const cwe = new Set();
  for (const weakness of cve.weaknesses ?? []) {
    for (const item of weakness.description ?? []) {
      const value = cleanText(item.value);
      if (/^CWE-\d+$/u.test(value)) cwe.add(value);
    }
  }
  const references = [...new Set((cve.references ?? []).map((item) => cleanText(item.url)).filter((url) => /^https:\/\//iu.test(url)))].slice(0, 30);
  const publishedAt = typeof cve.published === "string" && !Number.isNaN(Date.parse(cve.published)) ? new Date(cve.published).toISOString() : undefined;
  const lastModifiedAt = typeof cve.lastModified === "string" && !Number.isNaN(Date.parse(cve.lastModified)) ? new Date(cve.lastModified).toISOString() : undefined;
  return {
    id,
    ...(description ? { description } : {}),
    ...(publishedAt ? { publishedAt } : {}),
    ...(lastModifiedAt ? { lastModifiedAt } : {}),
    affectedProducts: [...affectedProducts.values()].map((product) => ({ ...product, versions: [...product.versions].sort() })).sort((left, right) => `${left.vendor} ${left.product}`.localeCompare(`${right.vendor} ${right.product}`)),
    ...(chooseCvss(cve) ? { cvss: chooseCvss(cve) } : {}),
    cwe: [...cwe].sort(),
    references,
  };
}

export function normalizeKevCatalog(payload) {
  if (!payload || typeof payload.catalogVersion !== "string" || !Array.isArray(payload.vulnerabilities)) {
    throw new Error("CISA KEV response did not match the expected catalog shape.");
  }
  if (payload.count !== payload.vulnerabilities.length) throw new Error("CISA KEV catalog count does not match its record list.");
  const records = new Map();
  for (const item of payload.vulnerabilities) {
    if (typeof item.cveID !== "string" || !/^CVE-\d{4}-\d{4,}$/u.test(item.cveID) || !isIsoDate(item.dateAdded) || !isIsoDate(item.dueDate) || !cleanText(item.vendorProject) || !cleanText(item.product) || !cleanText(item.vulnerabilityName) || !cleanText(item.shortDescription) || !cleanText(item.requiredAction)) {
      throw new Error("CISA KEV response contains an invalid CVE identifier or dateAdded value.");
    }
    if (records.has(item.cveID)) throw new Error(`CISA KEV response contains duplicate CVE ${item.cveID}.`);
    records.set(item.cveID, {
      listed: true,
      dateAdded: item.dateAdded,
      vendorProject: cleanText(item.vendorProject) || undefined,
      product: cleanText(item.product) || undefined,
      vulnerabilityName: cleanText(item.vulnerabilityName) || undefined,
      shortDescription: cleanText(item.shortDescription) || undefined,
      requiredAction: cleanText(item.requiredAction) || undefined,
      dueDate: item.dueDate,
      ...(cleanText(item.knownRansomwareCampaignUse) ? { knownRansomwareCampaignUse: cleanText(item.knownRansomwareCampaignUse) } : {}),
    });
  }
  if (typeof payload.dateReleased !== "string" || Number.isNaN(Date.parse(payload.dateReleased))) {
    throw new Error("CISA KEV response contains an invalid catalog release date.");
  }
  return { catalogVersion: payload.catalogVersion, dateReleased: new Date(payload.dateReleased).toISOString(), records };
}

export function normalizeEpssResponse(payload) {
  if (!payload || !Array.isArray(payload.data)) throw new Error("FIRST EPSS response did not contain a data array.");
  const records = new Map();
  for (const item of payload.data) {
    const score = Number(item.epss);
    const percentile = Number(item.percentile);
    if (typeof item.cve !== "string" || !/^CVE-\d{4}-\d{4,}$/u.test(item.cve) || !["string", "number"].includes(typeof item.epss) || cleanText(String(item.epss)) === "" || !["string", "number"].includes(typeof item.percentile) || cleanText(String(item.percentile)) === "" || !Number.isFinite(score) || !Number.isFinite(percentile) || !isIsoDate(item.date) || score < 0 || score > 1 || percentile < 0 || percentile > 1) {
      throw new Error("FIRST EPSS response contains an invalid record.");
    }
    if (records.has(item.cve)) throw new Error(`FIRST EPSS response contains duplicate CVE ${item.cve}.`);
    records.set(item.cve, { score, percentile, date: item.date });
  }
  return records;
}

function splitIds(ids, maxLength = 1_900) {
  const chunks = [];
  let chunk = [];
  let length = 0;
  for (const id of ids) {
    const nextLength = length + id.length + (chunk.length ? 1 : 0);
    if (chunk.length && nextLength > maxLength) {
      chunks.push(chunk);
      chunk = [];
      length = 0;
    }
    chunk.push(id);
    length += id.length + (chunk.length > 1 ? 1 : 0);
  }
  if (chunk.length) chunks.push(chunk);
  return chunks;
}

export async function collectCveDataset({ fetchImpl = globalThis.fetch, now = new Date(), sleep = delay } = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("A fetch implementation is required.");
  const through = new Date(now);
  const from = new Date(through.getTime() - LOOKBACK_DAYS * 86_400_000);
  let nvdRecords = [];
  const nvdFirstUrl = new URL(NVD_CVE_URL);
  nvdFirstUrl.searchParams.set("pubStartDate", from.toISOString());
  nvdFirstUrl.searchParams.set("pubEndDate", through.toISOString());
  nvdFirstUrl.searchParams.set("resultsPerPage", "1");
  nvdFirstUrl.searchParams.set("startIndex", "0");
  nvdFirstUrl.searchParams.set("noRejected", "");
  const nvdFirstResponse = await requestJson(nvdFirstUrl, { fetchImpl, sleep });
  if (!Array.isArray(nvdFirstResponse.data.vulnerabilities) || !Number.isInteger(nvdFirstResponse.data.totalResults)) {
    throw new Error("NVD response is missing pagination metadata or vulnerability records.");
  }
  const totalResults = nvdFirstResponse.data.totalResults;
  let nvdFetchedAt = nvdFirstResponse.requestedAt;
  if (totalResults <= 1) {
    nvdRecords = nvdFirstResponse.data.vulnerabilities;
  } else {
    const requestedTailCount = Math.min(NVD_TAIL_FETCH_RECORDS, totalResults);
    const startIndex = totalResults - requestedTailCount;
    const nvdTailUrl = new URL(NVD_CVE_URL);
    nvdTailUrl.searchParams.set("pubStartDate", from.toISOString());
    nvdTailUrl.searchParams.set("pubEndDate", through.toISOString());
    nvdTailUrl.searchParams.set("resultsPerPage", String(NVD_TAIL_FETCH_RECORDS));
    nvdTailUrl.searchParams.set("startIndex", String(startIndex));
    nvdTailUrl.searchParams.set("noRejected", "");
    const nvdTailResponse = await requestJson(nvdTailUrl, { fetchImpl, sleep, minIntervalMs: MIN_NVD_INTERVAL_MS, previousRequestAt: nvdFirstResponse.requestedAt });
    nvdFetchedAt = nvdTailResponse.requestedAt;
    if (!Array.isArray(nvdTailResponse.data.vulnerabilities) || nvdTailResponse.data.totalResults !== totalResults || nvdTailResponse.data.startIndex !== startIndex || nvdTailResponse.data.vulnerabilities.length !== requestedTailCount) {
      throw new Error("NVD tail pagination did not return the expected newest records.");
    }
    nvdRecords = nvdTailResponse.data.vulnerabilities;
  }

  const kevResponse = await requestJson(CISA_KEV_URL, { fetchImpl, sleep });
  const kev = normalizeKevCatalog(kevResponse.data);
  const normalized = new Map();
  for (const entry of nvdRecords) {
    const record = normalizeNvdRecord(entry);
    if (!record.publishedAt) throw new Error(`NVD record ${record.id} is missing its publication timestamp.`);
    if (normalized.has(record.id)) throw new Error(`NVD returned duplicate CVE ${record.id}.`);
    if (record.publishedAt < from.toISOString() || record.publishedAt > through.toISOString()) continue;
    normalized.set(record.id, record);
  }
  const eligibleNvdCount = normalized.size;
  const newestNvdRecords = [...normalized.values()].sort((left, right) => right.publishedAt.localeCompare(left.publishedAt)).slice(0, MAX_NVD_RECORDS);
  const nvdIncludedCount = newestNvdRecords.length;
  if (nvdIncludedCount > eligibleNvdCount) throw new Error("NVD included more records than its validated result set.");
  normalized.clear();
  for (const record of newestNvdRecords) normalized.set(record.id, record);

  const recentLimit = from.toISOString().slice(0, 10);
  const recentEnd = through.toISOString().slice(0, 10);
  for (const [id, kevInfo] of kev.records) {
    if (kevInfo.dateAdded < recentLimit || kevInfo.dateAdded > recentEnd || normalized.has(id)) continue;
    normalized.set(id, {
      id,
      description: kevInfo.shortDescription ?? kevInfo.vulnerabilityName,
      affectedProducts: [{ vendor: kevInfo.vendorProject, product: kevInfo.product, versions: [] }],
      cwe: [],
      references: [`https://nvd.nist.gov/vuln/detail/${id}`],
    });
  }

  const ids = [...normalized.keys()];
  const epssRecords = new Map();
  let epssFetchedAt = new Date().toISOString();
  for (const chunk of splitIds(ids)) {
    const url = new URL(EPSS_URL);
    url.searchParams.set("cve", chunk.join(","));
    url.searchParams.set("limit", String(chunk.length));
    const response = await requestJson(url, { fetchImpl, sleep });
    epssFetchedAt = new Date(response.requestedAt).toISOString();
    for (const [id, epss] of normalizeEpssResponse(response.data)) {
      if (epssRecords.has(id)) throw new Error(`FIRST EPSS returned duplicate CVE ${id} across batches.`);
      epssRecords.set(id, epss);
    }
  }

  const records = [...normalized.values()].map((record) => {
    const kevInfo = kev.records.get(record.id);
    return {
      ...record,
      kev: kevInfo ?? { listed: false },
      ...(epssRecords.has(record.id) ? { epss: epssRecords.get(record.id) } : {}),
    };
  }).sort((left, right) => (right.publishedAt ?? right.kev.dateAdded ?? "").localeCompare(left.publishedAt ?? left.kev.dateAdded ?? "") || left.id.localeCompare(right.id));

  const dataset = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    lookbackDays: LOOKBACK_DAYS,
    recordLimit: MAX_NVD_RECORDS,
    sources: {
      nvd: { url: NVD_CVE_URL, fetchedAt: new Date(nvdFetchedAt).toISOString(), from: from.toISOString(), through: through.toISOString(), totalAvailable: totalResults, includedRecent: nvdIncludedCount },
      cisaKev: { url: CISA_KEV_URL, fetchedAt: new Date(kevResponse.requestedAt).toISOString(), catalogVersion: kev.catalogVersion, dateReleased: kev.dateReleased },
      epss: { url: EPSS_URL, fetchedAt: epssFetchedAt },
    },
    records,
  };
  return cveDatasetSchema.parse(dataset);
}

export async function writeDatasetAtomic(outputPath, dataset) {
  const validated = cveDatasetSchema.parse(dataset);
  const absolutePath = path.resolve(outputPath);
  await mkdir(path.dirname(absolutePath), { recursive: true });
  const temporaryPath = `${absolutePath}.${process.pid}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(validated, null, 2)}\n`, { encoding: "utf8", flag: "wx" });
  await rename(temporaryPath, absolutePath);
}

async function main() {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const outputPath = path.resolve(scriptDir, "../../src/data/cve-intelligence.json");
  const dataset = await collectCveDataset();
  await writeDatasetAtomic(outputPath, dataset);
  process.stdout.write(`Actualización CVE lista: ${dataset.records.length} registros, generados ${dataset.generatedAt}.\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    await main();
  } catch (error) {
    process.stderr.write(`No se actualizó el dataset CVE: ${error.stack ?? error.message}\n`);
    process.exitCode = 1;
  }
}
