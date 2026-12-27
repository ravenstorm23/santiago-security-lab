import { z } from "astro/zod";

const cveIdSchema = z.string().regex(/^CVE-\d{4}-\d{4,}$/u);
const isoDateSchema = z.iso.date();
const isoDateTimeSchema = z.iso.datetime({ offset: true });
const httpsUrlSchema = z.url({ protocol: /^https$/ });

export const cveRecordSchema = z.object({
  id: cveIdSchema,
  description: z.string().trim().min(1).optional(),
  publishedAt: isoDateTimeSchema.optional(),
  lastModifiedAt: isoDateTimeSchema.optional(),
  affectedProducts: z.array(z.object({
    vendor: z.string().trim().min(1),
    product: z.string().trim().min(1),
    versions: z.array(z.string().trim().min(1)),
  }).strict()),
  cvss: z.object({
    version: z.enum(["2.0", "3.0", "3.1", "4.0"]),
    score: z.number().min(0).max(10),
    severity: z.string().trim().min(1).optional(),
    vector: z.string().trim().min(1).optional(),
  }).strict().optional(),
  cwe: z.array(z.string().regex(/^CWE-\d+$/u)),
  references: z.array(httpsUrlSchema),
  kev: z.object({
    listed: z.boolean(),
    dateAdded: isoDateSchema.optional(),
    vendorProject: z.string().trim().min(1).optional(),
    product: z.string().trim().min(1).optional(),
    vulnerabilityName: z.string().trim().min(1).optional(),
    shortDescription: z.string().trim().min(1).optional(),
    requiredAction: z.string().trim().min(1).optional(),
    dueDate: isoDateSchema.optional(),
    knownRansomwareCampaignUse: z.string().trim().min(1).optional(),
  }).strict(),
  epss: z.object({
    score: z.number().min(0).max(1),
    percentile: z.number().min(0).max(1),
    date: isoDateSchema,
  }).strict().optional(),
}).strict();

export const cveDatasetSchema = z.object({
  schemaVersion: z.literal(1),
  generatedAt: isoDateTimeSchema,
  lookbackDays: z.number().int().positive(),
  recordLimit: z.number().int().positive(),
  sources: z.object({
    nvd: z.object({ url: httpsUrlSchema, fetchedAt: isoDateTimeSchema, from: isoDateTimeSchema, through: isoDateTimeSchema, totalAvailable: z.number().int().nonnegative(), includedRecent: z.number().int().nonnegative() }).strict().optional(),
    cisaKev: z.object({ url: httpsUrlSchema, fetchedAt: isoDateTimeSchema, catalogVersion: z.string().trim().min(1), dateReleased: isoDateTimeSchema }).strict().optional(),
    epss: z.object({ url: httpsUrlSchema, fetchedAt: isoDateTimeSchema }).strict().optional(),
  }).strict(),
  records: z.array(cveRecordSchema),
}).strict().superRefine((dataset, context) => {
  const ids = new Set<string>();
  for (const [index, record] of dataset.records.entries()) {
    if (ids.has(record.id)) {
      context.addIssue({ code: "custom", path: ["records", index, "id"], message: "No se permiten CVE duplicados en el conjunto." });
    }
    ids.add(record.id);
  }
});

export type CveRecord = z.infer<typeof cveRecordSchema>;
export type CveDataset = z.infer<typeof cveDatasetSchema>;
