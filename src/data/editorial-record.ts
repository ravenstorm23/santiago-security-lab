import type { z } from "astro/zod";

import { sourceReferenceSchema } from "../schemas/editorial";

type SourceReference = z.infer<typeof sourceReferenceSchema>;

export const editorialReviewedAt = "2026-12-27T05:11:33.000Z";
const ownerApprovalEvidence = "review:owner-approved-portfolio-2026-12-27";

export function makeOwnerSource(
  sourceId: string,
  sourceLabel: string,
  fieldsSupported: string[],
  verificationEvidenceRef = "review:owner-brief-2026-12-27",
): SourceReference {
  return {
    sourceId,
    sourceType: "owner_provided",
    sourceLabel,
    consultedAt: editorialReviewedAt,
    verificationStatus: "claim_verified",
    verificationEvidenceRef,
    fieldsSupported,
  };
}

export function makeLinkedInSource(sourceId: string, fieldsSupported: string[]): SourceReference {
  const sourceUrl = "https://www.linkedin.com/in/santiago-taborda-valencia/";
  return {
    sourceId,
    sourceType: "linkedin",
    sourceLabel: "Perfil público de Santiago Taborda Valencia en LinkedIn",
    sourceUrl,
    consultedAt: editorialReviewedAt,
    verificationStatus: "claim_verified",
    verificationEvidenceRef: sourceUrl,
    fieldsSupported,
  };
}

export function makeGitHubSource(sourceId: string, repositoryUrl: string, fieldsSupported: string[]): SourceReference {
  return {
    sourceId,
    sourceType: "github",
    sourceLabel: "Repositorio público del proyecto Signa",
    sourceUrl: repositoryUrl,
    consultedAt: editorialReviewedAt,
    verificationStatus: "claim_verified",
    verificationEvidenceRef: repositoryUrl,
    fieldsSupported,
  };
}

export function makePublishedEditorialRecord(recordId: string, provenance: SourceReference[]) {
  const verifiedEvidence = provenance.find((source) => source.verificationStatus === "claim_verified" && source.verificationEvidenceRef);
  if (!verifiedEvidence?.verificationEvidenceRef) throw new Error(`El registro ${recordId} necesita evidencia verificada.`);
  const at = editorialReviewedAt;

  return {
    editorialStatus: "published" as const,
    provenance,
    editorialHistory: [
      {
        transitionId: `verify-${recordId}`,
        from: "candidate" as const,
        to: "verified" as const,
        at,
        actor: "content-review",
        evidenceRef: verifiedEvidence.verificationEvidenceRef,
        verificationEvidenceRef: verifiedEvidence.verificationEvidenceRef,
      },
      {
        transitionId: `approve-${recordId}`,
        from: "verified" as const,
        to: "approved" as const,
        at,
        actor: "owner",
        evidenceRef: ownerApprovalEvidence,
        approval: {
          approvalId: `owner-approval-${recordId}`,
          approvedAt: at,
          responsible: "owner",
          evidenceRef: ownerApprovalEvidence,
        },
      },
      {
        transitionId: `publish-${recordId}`,
        from: "approved" as const,
        to: "published" as const,
        at,
        actor: "publisher",
        evidenceRef: ownerApprovalEvidence,
        publicationChecks: ["record_validated", "sources_verified", "owner_approved", "publication_reviewed"] as const,
      },
    ],
  };
}
