import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { access, cp, mkdir, mkdtemp, readFile, readdir, rmdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const projectRoot = path.resolve(fileURLToPath(new URL("../", import.meta.url)));
const astroCli = path.join(projectRoot, "node_modules", "astro", "bin", "astro.mjs");
const isolatedProjectPrefix = path.join(tmpdir(), "santiago-taborda-valencia-astro-integration-");
const dateConsulted = "2026-11-10T11:00:00.000Z";
const dateVerified = "2026-11-10T12:00:00.000Z";
const dateApproved = "2026-11-10T13:00:00.000Z";
const datePublished = "2026-11-10T14:00:00.000Z";
const buildTimeoutMs = 120_000;
const terminationGraceMs = 5_000;

async function listFiles(directory, root = directory) {
  const children = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(children.map(async (child) => {
    const childPath = path.join(directory, child.name);
    if (child.isDirectory()) return listFiles(childPath, root);
    return [path.relative(root, childPath).replaceAll(path.sep, "/")];
  }));
  return nested.flat().sort();
}

async function snapshotFixtureInputs(root) {
  const directories = ["src/content/blog", "src/content/projects", "src/content/research", "src/pages"];
  return Object.fromEntries(await Promise.all(directories.map(async (directory) => [
    directory,
    await listFiles(path.join(root, directory)),
  ])));
}

function assertIsolatedRoot(root) {
  const relativeToProject = path.relative(projectRoot, root);
  assert.ok(relativeToProject.startsWith("..") || path.isAbsolute(relativeToProject), "Integration fixtures must be outside the repository.");
  assert.ok(root.startsWith(isolatedProjectPrefix), "Refusing to clean a path not created by this integration test.");
}

async function removeIsolatedProject(root) {
  assertIsolatedRoot(root);
  const nodeModulesPath = path.join(root, "node_modules");
  try {
    for (const entry of await readdir(nodeModulesPath, { withFileTypes: true })) {
      const entryPath = path.join(nodeModulesPath, entry.name);
      if (entry.isDirectory() && !entry.isSymbolicLink() && entry.name.startsWith("@")) {
        for (const scopedEntry of await readdir(entryPath, { withFileTypes: true })) {
          assert.ok(scopedEntry.isSymbolicLink(), `Refusing to remove a non-link dependency entry: ${path.join(entryPath, scopedEntry.name)}`);
          await rm(path.join(entryPath, scopedEntry.name), { force: true });
        }
        await rmdir(entryPath);
      } else if (entry.isSymbolicLink()) {
        await rm(entryPath, { force: true });
      }
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  await rm(root, { recursive: true, force: true });
}

async function createIsolatedProject() {
  const root = await mkdtemp(isolatedProjectPrefix);
  assertIsolatedRoot(root);
  try {
    await cp(path.join(projectRoot, "src"), path.join(root, "src"), { recursive: true, errorOnExist: true, force: false });
    for (const file of ["astro.config.mjs", "package.json", "package-lock.json", "tsconfig.json"]) {
      await cp(path.join(projectRoot, file), path.join(root, file), { errorOnExist: true, force: false });
    }
    const sourceModules = path.join(projectRoot, "node_modules");
    const isolatedModules = path.join(root, "node_modules");
    await mkdir(isolatedModules);
    for (const entry of await readdir(sourceModules, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      const sourceEntry = path.join(sourceModules, entry.name);
      const targetEntry = path.join(isolatedModules, entry.name);
      if (entry.name.startsWith("@") && entry.isDirectory() && !entry.isSymbolicLink()) {
        await mkdir(targetEntry);
        for (const scopedEntry of await readdir(sourceEntry)) {
          await symlink(
            path.join(sourceEntry, scopedEntry),
            path.join(targetEntry, scopedEntry),
            process.platform === "win32" ? "junction" : "dir",
          );
        }
      } else {
        await symlink(
          sourceEntry,
          targetEntry,
          process.platform === "win32" ? "junction" : "dir",
        );
      }
    }
    return { root, baseline: await snapshotFixtureInputs(root) };
  } catch (error) {
    await removeIsolatedProject(root);
    throw error;
  }
}

async function cleanAndVerifyIsolatedProject(project, fixturePaths) {
  try {
    await Promise.all(fixturePaths.map((file) => rm(file, { force: true })));
    assert.deepEqual(
      await snapshotFixtureInputs(project.root),
      project.baseline,
      "All test fixtures must be removed before the temporary project is discarded.",
    );
  } finally {
    await removeIsolatedProject(project.root);
  }
}

function runAstroBuild(root, outDir, label) {
  return new Promise((resolve) => {
    let child;
    let stdout = "";
    let stderr = "";
    let error;
    let timedOut = false;
    let timeoutReason;
    let terminationRequested = false;
    let forcedTerminationRequested = false;
    let settled = false;
    let timeoutTimer;
    let terminationTimer;

    const finish = (status, signal) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutTimer);
      clearTimeout(terminationTimer);
      resolve({
        error,
        status,
        signal,
        stdout,
        stderr,
        timedOut,
        timeoutReason,
        terminationRequested,
        forcedTerminationRequested,
      });
    };

    const requestTermination = (force = false) => {
      if (settled || !child || child.exitCode !== null || child.signalCode !== null) return;
      if (force) forcedTerminationRequested = true;
      else terminationRequested = true;
      try {
        child.kill(force ? "SIGKILL" : "SIGTERM");
      } catch (killError) {
        error ??= new Error(`Unable to ${force ? "force " : ""}terminate Astro build: ${killError.message}`, { cause: killError });
      }
    };

    try {
      child = spawn(process.execPath, [astroCli, "build", "--root", root, "--outDir", outDir], {
        cwd: root,
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (spawnError) {
      error = spawnError;
      finish(null, null);
      return;
    }

    child.stdout.setEncoding("utf8").on("data", (chunk) => { stdout += chunk; });
    child.stderr.setEncoding("utf8").on("data", (chunk) => { stderr += chunk; });
    child.once("error", (spawnError) => {
      error = spawnError;
      if (child.pid === undefined) finish(null, null);
    });
    child.once("close", (status, signal) => finish(status, signal));

    timeoutTimer = setTimeout(() => {
      timedOut = true;
      timeoutReason = `${label} exceeded the ${buildTimeoutMs} ms build timeout`;
      requestTermination();
      terminationTimer = setTimeout(() => {
        requestTermination(true);
      }, terminationGraceMs);
    }, buildTimeoutMs);
  });
}

function reportBuildResult(label, result) {
  process.stderr.write(
    `[${label}] exitCode=${result.status ?? "null"} signal=${result.signal ?? "null"} ` +
    `timedOut=${result.timedOut} terminationRequested=${result.terminationRequested} ` +
    `forcedTerminationRequested=${result.forcedTerminationRequested}` +
    `${result.timeoutReason ? ` reason=${result.timeoutReason}` : ""}` +
    `${result.error ? ` error=${result.error.message}` : ""}\n`,
  );
}

function forwardBuildOutput(result) {
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
}

async function listHtmlFiles(directory) {
  try {
    const children = await readdir(directory, { withFileTypes: true });
    const nested = await Promise.all(children.map((child) => {
      const childPath = path.join(directory, child.name);
      return child.isDirectory() ? listHtmlFiles(childPath) : child.name.endsWith(".html") ? [childPath] : [];
    }));
    return nested.flat();
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

test("Astro build rejects invalid editorial data and only renders an authorized published fixture", async () => {
  const fixtureId = randomUUID().replaceAll("-", "");
  const project = await createIsolatedProject();
  const projectsDir = path.join(project.root, "src", "content", "projects");
  const pagesDir = path.join(project.root, "src", "pages");
  const invalidFixture = path.join(projectsDir, `phase22-invalid-${fixtureId}.md`);
  const candidateFixture = path.join(projectsDir, `phase22-candidate-${fixtureId}.md`);
  const publishedFixture = path.join(projectsDir, `phase22-published-${fixtureId}.md`);
  const auditRoute = path.join(pagesDir, `phase22-audit-${fixtureId}.astro`);
  const invalidOutDir = path.join(project.root, `phase22-astro-invalid-${fixtureId}`);
  const validOutDir = path.join(project.root, `phase22-astro-valid-${fixtureId}`);
  const fixturePaths = [invalidFixture, candidateFixture, publishedFixture, auditRoute];

  const invalidData = `---\ntitle: Invalid Fixture ${fixtureId}\neditorialStatus: candidate\nprovenance:\n  - sourceType: owner_provided\n    sourceLabel: Temporary integration fixture\n    consultedAt: null\n    verificationStatus: source_accessible\n    fieldsSupported: [title]\neditorialHistory: []\n---\n`;
  const candidateData = `---\ntitle: Candidate Fixture ${fixtureId}\neditorialStatus: candidate\nprovenance:\n  - sourceType: owner_provided\n    sourceLabel: Temporary integration fixture\n    consultedAt: "${dateConsulted}"\n    verificationStatus: source_accessible\n    fieldsSupported: [title]\neditorialHistory: []\n---\n`;
  const publishedData = `---\ntitle: Authorized Published Fixture ${fixtureId}\neditorialStatus: published\nprovenance:\n  - sourceType: owner_provided\n    sourceLabel: Temporary integration fixture\n    consultedAt: "${dateConsulted}"\n    verificationStatus: claim_verified\n    verificationEvidenceRef: evidence:source-${fixtureId}\n    fieldsSupported: [title]\neditorialHistory:\n  - transitionId: transition-verify-${fixtureId}\n    from: candidate\n    to: verified\n    at: "${dateVerified}"\n    actor: reviewer\n    evidenceRef: evidence:source-${fixtureId}\n    verificationEvidenceRef: evidence:source-${fixtureId}\n  - transitionId: transition-approve-${fixtureId}\n    from: verified\n    to: approved\n    at: "${dateApproved}"\n    actor: owner\n    evidenceRef: review:approval-${fixtureId}\n    approval:\n      approvalId: approval-${fixtureId}\n      approvedAt: "${dateApproved}"\n      responsible: owner\n      evidenceRef: review:approval-${fixtureId}\n  - transitionId: transition-publish-${fixtureId}\n    from: approved\n    to: published\n    at: "${datePublished}"\n    actor: publisher\n    evidenceRef: review:publish-${fixtureId}\n    publicationChecks: [record_validated, sources_verified, owner_approved, publication_reviewed]\n---\n`;
  const routeData = `---\nimport { getPublishedProjects } from "../utils/editorial";\nconst projects = await getPublishedProjects();\n---\n<main>{projects.map(({ data }) => <p>{data.title}</p>)}</main>\n`;

  try {
    let invalidBuildFailure;
    await access(astroCli);
    for (const file of fixturePaths) {
      await assert.rejects(access(file), { code: "ENOENT" }, `Refusing to overwrite ${file}`);
    }

    await writeFile(invalidFixture, invalidData, "utf8");
    const invalidBuild = await runAstroBuild(project.root, invalidOutDir, "invalid-data build");
    reportBuildResult("invalid-data build", invalidBuild);
    forwardBuildOutput(invalidBuild);
    const invalidOutput = `${invalidBuild.stdout ?? ""}\n${invalidBuild.stderr ?? ""}`;
    try {
      assert.equal(invalidBuild.error, undefined, `Astro CLI could not execute: ${invalidBuild.error?.message ?? "unknown error"}`);
      assert.equal(invalidBuild.timedOut, false, `Invalid-data build timed out: ${invalidBuild.timeoutReason ?? "unknown reason"}`);
      assert.equal(invalidBuild.signal, null, `Invalid-data build terminated abnormally with signal ${invalidBuild.signal}`);
      assert.ok(Number.isInteger(invalidBuild.status), `Expected a numeric invalid-data exit code, got ${invalidBuild.status}`);
      assert.notEqual(invalidBuild.status, 0, `Expected build rejection, got:\n${invalidOutput}`);
      assert.match(invalidOutput, /\[InvalidContentEntryDataError\]/u, `Expected Astro's content schema diagnostic, got:\n${invalidOutput}`);
      assert.match(invalidOutput, /provenance\.0\.consultedAt/u, `Expected the invalid consultedAt field to be identified, got:\n${invalidOutput}`);
      assert.doesNotMatch(invalidOutput, /Assertion failed:/iu, `Astro child emitted a native/runtime assertion:\n${invalidOutput}`);
      assert.deepEqual(await listHtmlFiles(invalidOutDir), [], "Invalid editorial data must fail before any public HTML is emitted.");
    } catch (assertionError) {
      invalidBuildFailure = assertionError;
    }

    await rm(invalidFixture, { force: true });
    await writeFile(candidateFixture, candidateData, "utf8");
    await writeFile(publishedFixture, publishedData, "utf8");
    await writeFile(auditRoute, routeData, "utf8");

    const validBuild = await runAstroBuild(project.root, validOutDir, "authorized-data build");
    reportBuildResult("authorized-data build", validBuild);
    forwardBuildOutput(validBuild);
    const validOutput = `${validBuild.stdout ?? ""}\n${validBuild.stderr ?? ""}`;
    assert.equal(validBuild.error, undefined, `Astro CLI could not execute: ${validBuild.error?.message ?? "unknown error"}`);
    assert.equal(validBuild.timedOut, false, `Authorized build timed out: ${validBuild.timeoutReason ?? "unknown reason"}`);
    assert.equal(validBuild.signal, null, `Authorized build terminated abnormally with signal ${validBuild.signal}`);
    assert.equal(validBuild.status, 0, `Expected authorized build success, got:\n${validOutput}`);

    const routeHtmlPath = path.join(validOutDir, `phase22-audit-${fixtureId}`, "index.html");
    const routeHtml = await readFile(routeHtmlPath, "utf8");
    assert.match(routeHtml, new RegExp(`Authorized Published Fixture ${fixtureId}`, "u"));
    assert.doesNotMatch(routeHtml, new RegExp(`Candidate Fixture ${fixtureId}`, "u"));
    if (invalidBuildFailure) throw invalidBuildFailure;
  } finally {
    await cleanAndVerifyIsolatedProject(project, fixturePaths);
  }
});

test("Astro collection validation rejects a published claim reference with no provenance source", async () => {
  const fixtureId = randomUUID().replaceAll("-", "");
  const project = await createIsolatedProject();
  const blogDir = path.join(project.root, "src", "content", "blog");
  const invalidFixture = path.join(blogDir, `phase24-invalid-reference-${fixtureId}.md`);
  const outDir = path.join(project.root, `phase24-astro-invalid-reference-${fixtureId}`);

  const invalidData = `---\ntitle: Invalid Reference Fixture ${fixtureId}\ndescription: Temporary integration fixture\npubDate: "2026-11-10"\ncategory: security-research\neditorialStatus: published\nprovenance:\n  - sourceId: verified-source-${fixtureId}\n    sourceType: external\n    sourceLabel: Verified test source\n    sourceUrl: https://example.com/source-${fixtureId}\n    consultedAt: "${dateConsulted}"\n    verificationStatus: claim_verified\n    verificationEvidenceRef: evidence:verified-source-${fixtureId}\n    fieldsSupported: [claim-001]\nclaims:\n  - claimId: claim-001\n    statement: Fictional claim used only to validate the content schema.\nreferences:\n  - referenceId: ref-001\n    kind: claim_support\n    title: Unlinked source fixture\n    url: https://example.com/source-${fixtureId}\n    sourceId: missing-source-${fixtureId}\n    claimIds: [claim-001]\neditorialHistory:\n  - transitionId: transition-verify-${fixtureId}\n    from: candidate\n    to: verified\n    at: "${dateVerified}"\n    actor: reviewer\n    evidenceRef: evidence:verified-source-${fixtureId}\n    verificationEvidenceRef: evidence:verified-source-${fixtureId}\n  - transitionId: transition-approve-${fixtureId}\n    from: verified\n    to: approved\n    at: "${dateApproved}"\n    actor: owner\n    evidenceRef: review:approval-${fixtureId}\n    approval:\n      approvalId: approval-${fixtureId}\n      approvedAt: "${dateApproved}"\n      responsible: owner\n      evidenceRef: review:approval-${fixtureId}\n  - transitionId: transition-publish-${fixtureId}\n    from: approved\n    to: published\n    at: "${datePublished}"\n    actor: publisher\n    evidenceRef: review:publish-${fixtureId}\n    publicationChecks: [record_validated, sources_verified, owner_approved, publication_reviewed]\n---\n`;

  try {
    await assert.rejects(access(invalidFixture), { code: "ENOENT" }, `Refusing to overwrite ${invalidFixture}`);
    await writeFile(invalidFixture, invalidData, "utf8");

    const build = await runAstroBuild(project.root, outDir, "invalid claim-reference build");
    reportBuildResult("invalid claim-reference build", build);
    forwardBuildOutput(build);
    const output = `${build.stdout ?? ""}\n${build.stderr ?? ""}`;

    assert.equal(build.error, undefined, `Astro CLI could not execute: ${build.error?.message ?? "unknown error"}`);
    assert.equal(build.timedOut, false, `Invalid reference build timed out: ${build.timeoutReason ?? "unknown reason"}`);
    assert.equal(build.signal, null, `Invalid reference build terminated abnormally with signal ${build.signal}`);
    assert.ok(Number.isInteger(build.status), `Expected a numeric build exit code, got ${build.status}`);
    assert.notEqual(build.status, 0, `Expected an orphan claim reference to fail the Astro collection build:\n${output}`);
    assert.match(output, /InvalidContentEntryDataError/u, `Expected Astro's content schema diagnostic, got:\n${output}`);
    assert.match(output, /references\.0\.sourceId/u, `Expected the missing sourceId path in the diagnostic, got:\n${output}`);
    assert.deepEqual(await listHtmlFiles(outDir), [], "Invalid claim references must fail before public HTML is emitted.");
  } finally {
    await cleanAndVerifyIsolatedProject(project, [invalidFixture]);
  }
});

test("published blog entries generate static detail pages while candidates stay private", async () => {
  const fixtureId = randomUUID().replaceAll("-", "");
  const project = await createIsolatedProject();
  const blogDir = path.join(project.root, "src", "content", "blog");
  const candidateId = `phase4-candidate-${fixtureId}`;
  const publishedId = `phase4-published-${fixtureId}`;
  const candidateFixture = path.join(blogDir, `${candidateId}.md`);
  const publishedFixture = path.join(blogDir, `${publishedId}.md`);
  const outDir = path.join(project.root, `phase4-blog-build-${fixtureId}`);
  const fixturePaths = [candidateFixture, publishedFixture];

  const candidateData = `---\ntitle: Candidate blog fixture ${fixtureId}\ndescription: A candidate article that must remain private.\npubDate: "2026-11-10"\ncategory: security-research\neditorialStatus: candidate\nprovenance:\n  - sourceType: owner_provided\n    sourceLabel: Temporary integration fixture\n    consultedAt: "${dateConsulted}"\n    verificationStatus: source_accessible\n    fieldsSupported: [title]\nclaims: []\nreferences: []\ntags: [fixture]\neditorialHistory: []\n---\nCandidate-only body ${fixtureId}.\n`;
  const publishedData = `---\ntitle: Published blog fixture ${fixtureId}\ndescription: A published article used to verify static output.\npubDate: "2026-11-10"\ncategory: security-research\neditorialStatus: published\nprovenance:\n  - sourceId: source-${fixtureId}\n    sourceType: external\n    sourceLabel: Temporary integration fixture source\n    sourceUrl: https://example.com/${fixtureId}\n    consultedAt: "${dateConsulted}"\n    verificationStatus: claim_verified\n    verificationEvidenceRef: https://example.com/evidence/${fixtureId}\n    fieldsSupported: [published claim]\nclaims:\n  - claimId: claim-${fixtureId}\n    statement: This test claim has a matching verified fixture reference.\nreferences:\n  - referenceId: reference-${fixtureId}\n    kind: claim_support\n    title: Temporary integration fixture source\n    url: https://example.com/${fixtureId}\n    sourceId: source-${fixtureId}\n    claimIds: [claim-${fixtureId}]\ntags: [fixture, integration]\neditorialHistory:\n  - transitionId: verified-${fixtureId}\n    from: candidate\n    to: verified\n    at: "${dateVerified}"\n    actor: Test Owner\n    evidenceRef: review:phase4/${fixtureId}/verification\n    verificationEvidenceRef: https://example.com/evidence/${fixtureId}\n  - transitionId: approved-${fixtureId}\n    from: verified\n    to: approved\n    at: "${dateApproved}"\n    actor: Test Owner\n    evidenceRef: review:phase4/${fixtureId}/approval\n    approval:\n      approvalId: approval-${fixtureId}\n      approvedAt: "${dateApproved}"\n      responsible: Test Owner\n      evidenceRef: review:phase4/${fixtureId}/approval\n  - transitionId: published-${fixtureId}\n    from: approved\n    to: published\n    at: "${datePublished}"\n    actor: Test Owner\n    evidenceRef: review:phase4/${fixtureId}/publication\n    publicationChecks: [record_validated, sources_verified, owner_approved, publication_reviewed]\n---\nPublished integration body ${fixtureId}.\n`;

  try {
    await writeFile(candidateFixture, candidateData, "utf8");
    await writeFile(publishedFixture, publishedData, "utf8");
    const build = await runAstroBuild(project.root, outDir, "published-blog build");
    const output = `${build.stdout}\n${build.stderr}`;
    forwardBuildOutput(build);
    assert.equal(build.error, undefined, `Expected the published blog fixture build to start: ${build.error?.message ?? "unknown error"}`);
    assert.equal(build.timedOut, false, "The published blog fixture build must finish before the timeout.");
    assert.equal(build.status, 0, `Expected the published blog fixture build to pass:\n${output}`);

    const listing = await readFile(path.join(outDir, "blog", "index.html"), "utf8");
    assert.match(listing, new RegExp(`Published blog fixture ${fixtureId}`, "u"));
    assert.doesNotMatch(listing, new RegExp(`Candidate blog fixture ${fixtureId}`, "u"));
    assert.match(listing, /name="q"/u, "The static listing must include its local search control.");
    assert.match(listing, /name="category"/u, "The static listing must include its category filter.");

    const detail = await readFile(path.join(outDir, "blog", publishedId, "index.html"), "utf8");
    assert.match(detail, new RegExp(`Published blog fixture ${fixtureId}`, "u"));
    assert.match(detail, new RegExp(`https://ravenstorm23\\.github\\.io/santiago-taborda-valencia/blog/${publishedId}/`, "u"), "The detail page must include its canonical URL under the configured base path.");
    assert.match(detail, /href="\/santiago-taborda-valencia\/blog\/" aria-current="page">Publicaciones</u, "The active blog navigation link must match the route under the configured base path.");
    await assert.rejects(access(path.join(outDir, "blog", candidateId, "index.html")), { code: "ENOENT" });
    const sitemap = await readFile(path.join(outDir, "sitemap.xml"), "utf8");
    assert.match(sitemap, new RegExp(`https://ravenstorm23\\.github\\.io/santiago-taborda-valencia/blog/${publishedId}/`, "u"));
    assert.doesNotMatch(sitemap, new RegExp(candidateId, "u"));
    const robots = await readFile(path.join(outDir, "robots.txt"), "utf8");
    assert.match(robots, /Sitemap: https:\/\/ravenstorm23\.github\.io\/santiago-taborda-valencia\/sitemap\.xml/u);
  } finally {
    await cleanAndVerifyIsolatedProject(project, fixturePaths);
  }
});
