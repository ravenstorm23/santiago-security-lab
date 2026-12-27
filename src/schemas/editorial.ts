import { z } from "astro/zod";

import { editorialStatuses, verificationStatuses } from "../types/editorial";

const httpsUrl = z.url({ protocol: /^https$/ });
const isoTimestampSchema = z
  .string()
  .refine(
    (value) => z.iso.datetime({ precision: 3 }).safeParse(value).success,
    "Debe ser una fecha y hora ISO 8601 UTC con milisegundos, por ejemplo 2026-11-10T12:00:00.000Z.",
  );
const evidenceReferenceSchema = z.union([
  httpsUrl,
  z.string().regex(/^(?:review|evidence):[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$/u),
]);
const transitionIdSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{2,127}$/u);
const sourceIdSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{2,127}$/u);

export const sourceReferenceSchema = z
  .object({
    sourceId: sourceIdSchema.optional(),
    sourceType: z.enum([
      "owner_provided",
      "linkedin",
      "github",
      "official_credential",
      "external",
    ]),
    sourceLabel: z.string().trim().min(1),
    sourceUrl: httpsUrl.optional(),
    consultedAt: isoTimestampSchema,
    verificationStatus: z.enum(verificationStatuses),
    verificationEvidenceRef: evidenceReferenceSchema.optional(),
    fieldsSupported: z.array(z.string().trim().min(1)).min(1),
  }).strict()
  .superRefine((source, context) => {
    if (source.verificationStatus === "claim_verified" && !source.verificationEvidenceRef) {
      context.addIssue({
        code: "custom",
        path: ["verificationEvidenceRef"],
        message: "Una afirmación verificada requiere una referencia a su evidencia.",
      });
    }
  });

const approvalEvidenceSchema = z.object({
  approvalId: transitionIdSchema,
  approvedAt: isoTimestampSchema,
  responsible: z.string().trim().min(1),
  evidenceRef: evidenceReferenceSchema,
}).strict();

const transitionBase = {
  transitionId: transitionIdSchema,
  at: isoTimestampSchema,
  actor: z.string().trim().min(1),
  evidenceRef: evidenceReferenceSchema,
};

export const editorialTransitionSchema = z.discriminatedUnion("to", [
  z.object({
    ...transitionBase,
    from: z.literal("candidate"),
    to: z.literal("verified"),
    verificationEvidenceRef: evidenceReferenceSchema,
  }).strict(),
  z.object({
    ...transitionBase,
    from: z.literal("verified"),
    to: z.literal("approved"),
    approval: approvalEvidenceSchema,
  }).strict(),
  z.object({
    ...transitionBase,
    from: z.literal("approved"),
    to: z.literal("published"),
    publicationChecks: z.tuple([
      z.literal("record_validated"),
      z.literal("sources_verified"),
      z.literal("owner_approved"),
      z.literal("publication_reviewed"),
    ]),
  }).strict(),
]);

export const editorialFieldsSchema = z
  .object({
    editorialStatus: z.enum(editorialStatuses),
    provenance: z.array(sourceReferenceSchema).min(1),
    editorialHistory: z.array(editorialTransitionSchema).default([]),
  }).strict()
  .superRefine((record, context) => {
    const sourceIds = new Set<string>();
    for (const [index, source] of record.provenance.entries()) {
      if (source.sourceId && sourceIds.has(source.sourceId)) {
        context.addIssue({
          code: "custom",
          path: ["provenance", index, "sourceId"],
          message: "Cada fuente debe tener un sourceId único dentro del registro.",
        });
      }
      if (source.sourceId) sourceIds.add(source.sourceId);
    }

    let state: (typeof editorialStatuses)[number] = "candidate";
    let previousAt: string | undefined;
    let verifiedAt: string | undefined;
    let approval: z.infer<typeof approvalEvidenceSchema> | undefined;
    const transitionIds = new Set<string>();
    const transitionFingerprints = new Set<string>();

    for (const [index, event] of record.editorialHistory.entries()) {
      const { transitionId: _transitionId, ...eventPayload } = event;
      const fingerprint = JSON.stringify(eventPayload);
      if (transitionFingerprints.has(fingerprint)) {
        context.addIssue({
          code: "custom",
          path: ["editorialHistory", index],
          message: "El historial no puede repetir el mismo evento editorial.",
        });
      }
      transitionFingerprints.add(fingerprint);

      if (transitionIds.has(event.transitionId)) {
        context.addIssue({
          code: "custom",
          path: ["editorialHistory", index, "transitionId"],
          message: "Cada transición debe tener un identificador único dentro del historial.",
        });
      }
      transitionIds.add(event.transitionId);

      if (event.from !== state || event.to !== editorialStatuses[editorialStatuses.indexOf(state) + 1]) {
        context.addIssue({
          code: "custom",
          path: ["editorialHistory", index],
          message: `Transición inválida: desde ${state} solo se permite el siguiente estado editorial.`,
        });
      }

      if (previousAt && event.at < previousAt) {
        context.addIssue({
          code: "custom",
          path: ["editorialHistory", index, "at"],
          message: "La fecha de una transición no puede preceder al evento anterior.",
        });
      }

      if (event.to === "verified") {
        verifiedAt = event.at;
        const matchingEvidence = record.provenance.some(
          (source) =>
            source.verificationStatus === "claim_verified" &&
            source.verificationEvidenceRef === event.verificationEvidenceRef,
        );
        if (!matchingEvidence) {
          context.addIssue({
            code: "custom",
            path: ["editorialHistory", index, "verificationEvidenceRef"],
            message: "La evidencia de transición debe corresponder a una fuente verificada del registro.",
          });
        }
        if (record.provenance.some((source) => ["conflict", "unavailable", "not_checked"].includes(source.verificationStatus))) {
          context.addIssue({
            code: "custom",
            path: ["provenance"],
            message: "No se puede verificar un registro con fuentes en conflicto, inaccesibles o no revisadas.",
          });
        }
        for (const [sourceIndex, source] of record.provenance.entries()) {
          if (source.consultedAt > event.at) {
            context.addIssue({
              code: "custom",
              path: ["provenance", sourceIndex, "consultedAt"],
              message: "La fuente debe haberse consultado antes o en la fecha de verificación.",
            });
          }
        }
      }

      if (event.to === "approved") {
        approval = event.approval;
        if (
          event.actor !== approval.responsible ||
          approval.approvedAt !== event.at ||
          (verifiedAt !== undefined && approval.approvedAt < verifiedAt)
        ) {
          context.addIssue({
            code: "custom",
            path: ["editorialHistory", index, "approval"],
            message: "La aprobación debe identificar al responsable, coincidir con el evento y no preceder a la verificación.",
          });
        }
      }

      if (event.to === "published") {
        if (!approval || approval.approvedAt > event.at) {
          context.addIssue({
            code: "custom",
            path: ["editorialHistory", index],
            message: "La publicación requiere una aprobación previa válida en el historial.",
          });
        }
        for (const [sourceIndex, source] of record.provenance.entries()) {
          if (source.verificationStatus !== "claim_verified") {
            context.addIssue({
              code: "custom",
              path: ["provenance", sourceIndex, "verificationStatus"],
              message: "Cada fuente declarada como respaldo debe estar verificada antes de publicar.",
            });
          }
        }
      }

      state = event.to;
      previousAt = event.at;
    }

    if (state !== record.editorialStatus) {
      context.addIssue({
        code: "custom",
        path: ["editorialStatus"],
        message: `El estado declarado (${record.editorialStatus}) no coincide con el historial (${state}).`,
      });
    }
  });

export type EditorialSnapshot = z.infer<typeof editorialFieldsSchema>;
export type EditorialTransition = z.infer<typeof editorialTransitionSchema>;
export type ApprovalEvidence = z.infer<typeof approvalEvidenceSchema>;
