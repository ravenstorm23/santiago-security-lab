export const editorialStatuses = [
  "candidate",
  "verified",
  "approved",
  "published",
] as const;

export type EditorialStatus = (typeof editorialStatuses)[number];

export const verificationStatuses = [
  "not_checked",
  "source_accessible",
  "claim_verified",
  "conflict",
  "unavailable",
] as const;

export type VerificationStatus = (typeof verificationStatuses)[number];
