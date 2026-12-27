import { z } from "astro/zod";

import { editorialFieldsSchema, sourceReferenceSchema } from "./editorial";

const httpsUrl = z.url({ protocol: /^https$/ });
const isoDateSchema = z
  .string()
  .refine((value) => z.iso.date().safeParse(value).success, "Debe ser una fecha ISO 8601 válida (YYYY-MM-DD).")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));
const projectDateSchema = z
  .string()
  .regex(/^\d{4}-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?$/u)
  .refine((value) => value.length === 7 || z.iso.date().safeParse(value).success, "Debe ser una fecha ISO válida con precisión de mes o día.");

function lastDayOfMonth(value: string): number {
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function hasReversedProjectRange(startDate: string, endDate: string): boolean {
  const earliestStart = startDate.length === 7 ? `${startDate}-01` : startDate;
  const latestEnd = endDate.length === 7 ? `${endDate}-${lastDayOfMonth(endDate)}` : endDate;
  return latestEnd < earliestStart;
}

export { sourceReferenceSchema } from "./editorial";

export { editorialFieldsSchema } from "./editorial";

export const projectSchema = editorialFieldsSchema.extend({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1).optional(),
  context: z.string().trim().min(1).optional(),
  problem: z.string().trim().min(1).optional(),
  objectives: z.array(z.string().trim().min(1)).optional(),
  technologies: z.array(z.string().trim().min(1)).optional(),
  features: z.array(z.string().trim().min(1)).optional(),
  architecture: z.string().trim().min(1).optional(),
  contributions: z.string().trim().min(1).optional(),
  repositoryUrl: httpsUrl.optional(),
  demos: z.array(httpsUrl).optional(),
  images: z
    .array(
      z.object({
        src: z.union([
          httpsUrl,
          z.string().regex(/^\/(?!\/)[^\s]*$/u, "La ruta local de imagen debe ser absoluta y del mismo origen."),
        ]),
        alt: z.string().trim().min(1),
      }).strict(),
    )
    .optional(),
  startDate: projectDateSchema.optional(),
  endDate: projectDateSchema.optional(),
}).strict().superRefine((record, context) => {
  if (record.startDate && record.endDate && hasReversedProjectRange(record.startDate, record.endDate)) {
    context.addIssue({ code: "custom", path: ["endDate"], message: "La fecha final no puede preceder a la inicial." });
  }
});

const blogCategories = [
  "cve-vulnerability-intelligence",
  "threat-intelligence",
  "cloud-security",
  "endpoint-security",
  "security-operations",
  "devsecops",
  "malware-analysis",
  "security-research",
] as const;

const stableIdSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{2,127}$/u);

export const contentClaimSchema = z.object({
  claimId: stableIdSchema,
  statement: z.string().trim().min(1),
}).strict();

const claimSupportFields = {
  sourceId: stableIdSchema,
  claimIds: z.array(stableIdSchema).min(1),
};

const informationalReferenceSchema = z.object({
  referenceId: stableIdSchema,
  kind: z.literal("informational"),
  title: z.string().trim().min(1),
  url: httpsUrl,
}).strict();

const claimSupportReferenceSchema = z.object({
  referenceId: stableIdSchema,
  kind: z.literal("claim_support"),
  title: z.string().trim().min(1),
  url: httpsUrl,
  ...claimSupportFields,
}).strict();

const contentReferenceSchema = z.discriminatedUnion("kind", [
  informationalReferenceSchema,
  claimSupportReferenceSchema,
]);

const originalUrlSchema = z.discriminatedUnion("relation", [
  z.object({
    relation: z.literal("origin_only"),
    url: httpsUrl,
  }).strict(),
  z.object({
    relation: z.literal("claim_support"),
    url: httpsUrl,
    ...claimSupportFields,
  }).strict(),
]);

type ContentClaim = z.infer<typeof contentClaimSchema>;
type ContentReference = z.infer<typeof contentReferenceSchema>;
type OriginalUrl = z.infer<typeof originalUrlSchema>;
type ProvenanceSource = z.infer<typeof sourceReferenceSchema>;

type ClaimSupportLink = {
  url: string;
  sourceId: string;
  claimIds: string[];
  path: (string | number)[];
};

function normalizedReferenceUrl(value: string): string {
  const url = new URL(value);
  url.hash = "";
  return url.href;
}

function validateClaimTraceability(
  record: {
    editorialStatus: string;
    provenance: ProvenanceSource[];
    claims: ContentClaim[];
  },
  references: ContentReference[],
  originalUrl: OriginalUrl | undefined,
  context: z.RefinementCtx,
): void {
  const claimsById = new Map<string, number>();
  for (const [index, claim] of record.claims.entries()) {
    if (claimsById.has(claim.claimId)) {
      context.addIssue({
        code: "custom",
        path: ["claims", index, "claimId"],
        message: "Cada afirmación debe tener un claimId único dentro del contenido.",
      });
    }
    claimsById.set(claim.claimId, index);
  }

  const sourcesById = new Map<string, ProvenanceSource>();
  for (const source of record.provenance) {
    if (source.sourceId && !sourcesById.has(source.sourceId)) {
      sourcesById.set(source.sourceId, source);
    }
  }

  const supportLinks: ClaimSupportLink[] = [];
  const urlUses = new Map<string, { usage: "informational" | "claim_support"; path: (string | number)[] }>();
  const referenceIds = new Set<string>();
  const registerUrl = (url: string, usage: "informational" | "claim_support", path: (string | number)[]) => {
    const normalizedUrl = normalizedReferenceUrl(url);
    const previous = urlUses.get(normalizedUrl);
    if (previous && previous.usage !== usage) {
      context.addIssue({
        code: "custom",
        path: [...path, "url"],
        message: "La misma URL no puede clasificarse como informativa y como respaldo de afirmaciones.",
      });
    } else if (!previous) {
      urlUses.set(normalizedUrl, { usage, path });
    }
  };

  for (const [index, reference] of references.entries()) {
    const path = ["references", index];
    if (referenceIds.has(reference.referenceId)) {
      context.addIssue({
        code: "custom",
        path: [...path, "referenceId"],
        message: "Cada referencia debe tener un referenceId único dentro del contenido.",
      });
    }
    referenceIds.add(reference.referenceId);

    if (reference.kind === "claim_support") {
      supportLinks.push({ ...reference, path });
      registerUrl(reference.url, "claim_support", path);
    } else {
      registerUrl(reference.url, "informational", path);
    }
  }

  if (originalUrl) {
    const usage = originalUrl.relation === "claim_support" ? "claim_support" : "informational";
    registerUrl(originalUrl.url, usage, ["originalUrl"]);
    if (originalUrl.relation === "claim_support") {
      supportLinks.push({ ...originalUrl, path: ["originalUrl"] });
    }
  }

  const supportedClaims = new Set<string>();
  for (const link of supportLinks) {
    const source = sourcesById.get(link.sourceId);
    if (!source) {
      context.addIssue({
        code: "custom",
        path: [...link.path, "sourceId"],
        message: `No existe una fuente de provenance con sourceId "${link.sourceId}".`,
      });
    } else {
      if (source.verificationStatus !== "claim_verified") {
        context.addIssue({
          code: "custom",
          path: [...link.path, "sourceId"],
          message: "La fuente vinculada a una afirmación debe tener estado claim_verified.",
        });
      }
      if (!source.sourceUrl || normalizedReferenceUrl(source.sourceUrl) !== normalizedReferenceUrl(link.url)) {
        context.addIssue({
          code: "custom",
          path: [...link.path, "url"],
          message: "La URL de respaldo debe corresponder a la URL de la fuente de procedencia vinculada.",
        });
      }
    }

    for (const [claimIndex, claimId] of link.claimIds.entries()) {
      if (!claimsById.has(claimId)) {
        context.addIssue({
          code: "custom",
          path: [...link.path, "claimIds", claimIndex],
          message: `No existe una afirmación con claimId "${claimId}" en el contenido.`,
        });
      } else {
        supportedClaims.add(claimId);
      }
    }
  }

  if (record.editorialStatus === "published") {
    for (const [index, claim] of record.claims.entries()) {
      if (!supportedClaims.has(claim.claimId)) {
        context.addIssue({
          code: "custom",
          path: ["claims", index, "claimId"],
          message: "Cada afirmación publicada requiere al menos una referencia claim_support válida.",
        });
      }
    }
  }
}

export const blogSchema = editorialFieldsSchema.extend({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  pubDate: isoDateSchema,
  updatedDate: isoDateSchema.optional(),
  category: z.enum(blogCategories),
  claims: z.array(contentClaimSchema),
  references: z.array(contentReferenceSchema),
  tags: z.array(z.string().trim().min(1)).default([]),
}).strict().superRefine((record, context) => {
  if (record.updatedDate && record.updatedDate < record.pubDate) {
    context.addIssue({ code: "custom", path: ["updatedDate"], message: "La fecha de actualización no puede preceder a la publicación." });
  }
  validateClaimTraceability(record, record.references, undefined, context);
});

export const researchNoteSchema = editorialFieldsSchema.extend({
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  topic: z.array(z.string().trim().min(1)).min(1),
  authorRelation: z.enum(["original", "shared", "commentary", "unknown"]),
  originalUrl: originalUrlSchema,
  claims: z.array(contentClaimSchema),
  pubDate: isoDateSchema.optional(),
  references: z.array(contentReferenceSchema).default([]),
}).strict().superRefine((record, context) => {
  validateClaimTraceability(record, record.references, record.originalUrl, context);
});
