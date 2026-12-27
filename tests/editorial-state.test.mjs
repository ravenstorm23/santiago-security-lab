import assert from "node:assert/strict";
import test from "node:test";

import { editorialFieldsSchema, sourceReferenceSchema } from "../src/schemas/editorial.ts";
import { transitionEditorialRecord } from "../src/utils/editorial-state.ts";

const date = "2026-11-10T12:00:00.000Z";
const candidateRecord = () => ({
  editorialStatus: "candidate",
  provenance: [
    {
      sourceType: "owner_provided",
      sourceLabel: "Fixture técnica de prueba (no corresponde a una persona real)",
      sourceUrl: "https://example.com/source",
      consultedAt: date,
      verificationStatus: "source_accessible",
      fieldsSupported: ["title"],
    },
  ],
  editorialHistory: [],
});

function assertIssueAt(result, expectedPath, expectedMessage) {
  assert.equal(result.success, false, "Se esperaba que la validación rechazara el registro.");
  assert.ok(
    result.error.issues.some((issue) =>
      issue.path.join(".") === expectedPath && (!expectedMessage || issue.message.includes(expectedMessage))),
    `No se encontró el issue esperado en ${expectedPath}: ${JSON.stringify(result.error.issues)}`,
  );
}

function assertZodErrorAt(action, expectedPath) {
  assert.throws(action, (error) => {
    assert.equal(error.name, "ZodError");
    assert.ok(error.issues.some((issue) => issue.path.join(".").startsWith(expectedPath)));
    return true;
  });
}

function verifiedRecord() {
  const record = candidateRecord();
  record.provenance[0].verificationStatus = "claim_verified";
  record.provenance[0].verificationEvidenceRef = "review:source-check-001";
  return transitionEditorialRecord(record, {
    transitionId: "transition-verify-001",
    from: "candidate",
    to: "verified",
    at: date,
    actor: "reviewer@example.invalid",
    evidenceRef: "review:source-check-001",
    verificationEvidenceRef: "review:source-check-001",
  });
}

function approvedRecord() {
  return transitionEditorialRecord(verifiedRecord(), {
    transitionId: "transition-approve-001",
    from: "verified",
    to: "approved",
    at: date,
    actor: "owner@example.invalid",
    evidenceRef: "review:owner-approval-001",
    approval: {
      approvalId: "approval-001",
      approvedAt: date,
      responsible: "owner@example.invalid",
      evidenceRef: "review:owner-approval-001",
    },
  });
}

function publishedRecord() {
  return transitionEditorialRecord(approvedRecord(), {
    transitionId: "transition-publish-001",
    from: "approved",
    to: "published",
    at: date,
    actor: "publisher@example.invalid",
    evidenceRef: "review:publication-001",
    publicationChecks: ["record_validated", "sources_verified", "owner_approved", "publication_reviewed"],
  });
}

test("accepts a valid candidate record with provenance and no history", () => {
  assert.equal(editorialFieldsSchema.parse(candidateRecord()).editorialStatus, "candidate");
});

test("authorizes candidate → verified when source evidence is present", () => {
  assert.equal(verifiedRecord().editorialStatus, "verified");
});

test("authorizes verified → approved with traceable owner approval", () => {
  assert.equal(approvedRecord().editorialStatus, "approved");
});

test("authorizes approved → published after all publication checks", () => {
  assert.equal(publishedRecord().editorialStatus, "published");
});

test("publishes when every declared supporting source is claim_verified", () => {
  const record = approvedRecord();
  record.provenance.push({
    ...candidateRecord().provenance[0],
    sourceLabel: "Segunda fuente con afirmación verificada",
    verificationStatus: "claim_verified",
    verificationEvidenceRef: "review:second-source-check-001",
    fieldsSupported: ["summary"],
  });

  const published = transitionEditorialRecord(record, {
    transitionId: "transition-publish-all-sources-verified",
    from: "approved",
    to: "published",
    at: date,
    actor: "publisher@example.invalid",
    evidenceRef: "review:publication-all-sources-verified",
    publicationChecks: ["record_validated", "sources_verified", "owner_approved", "publication_reviewed"],
  });

  assert.equal(published.editorialStatus, "published");
});

test("rejects publication when any supporting source is only accessible", () => {
  const record = approvedRecord();
  record.provenance.push({
    ...candidateRecord().provenance[0],
    sourceLabel: "Recurso accesible cuya afirmación aún no se verificó",
    fieldsSupported: ["summary"],
  });

  assert.equal(editorialFieldsSchema.parse(record).editorialStatus, "approved");
  assertZodErrorAt(
    () => transitionEditorialRecord(record, {
      transitionId: "transition-publish-unverified-source",
      from: "approved",
      to: "published",
      at: date,
      actor: "publisher@example.invalid",
      evidenceRef: "review:publication-unverified-source",
      publicationChecks: ["record_validated", "sources_verified", "owner_approved", "publication_reviewed"],
    }),
    "provenance.1.verificationStatus",
  );
});

test("continues to reject not_checked, conflict, and unavailable sources when verifying", () => {
  for (const verificationStatus of ["not_checked", "conflict", "unavailable"]) {
    const record = candidateRecord();
    record.provenance[0].verificationStatus = verificationStatus;
    record.provenance[0].verificationEvidenceRef = "review:source-check-001";

    assertZodErrorAt(
      () => transitionEditorialRecord(record, {
        transitionId: `transition-verify-${verificationStatus}`,
        from: "candidate",
        to: "verified",
        at: date,
        actor: "reviewer@example.invalid",
        evidenceRef: "review:source-check-001",
        verificationEvidenceRef: "review:source-check-001",
      }),
      "provenance",
    );
  }
});

test("rejects candidate → published", () => {
  assertZodErrorAt(
    () => transitionEditorialRecord(candidateRecord(), {
      transitionId: "skip-001",
      from: "candidate",
      to: "published",
      at: date,
      actor: "reviewer@example.invalid",
      evidenceRef: "review:skip-001",
      publicationChecks: ["record_validated", "sources_verified", "owner_approved", "publication_reviewed"],
    }),
    "editorialHistory.0",
  );
});

test("rejects verified → published", () => {
  assertZodErrorAt(
    () => transitionEditorialRecord(verifiedRecord(), {
      transitionId: "skip-002",
      from: "verified",
      to: "published",
      at: date,
      actor: "publisher@example.invalid",
      evidenceRef: "review:skip-002",
      publicationChecks: ["record_validated", "sources_verified", "owner_approved", "publication_reviewed"],
    }),
    "editorialHistory.1",
  );
});

test("rejects approval without identifier", () => {
  const event = {
    transitionId: "transition-approve-002",
    from: "verified",
    to: "approved",
    at: date,
    actor: "owner@example.invalid",
    evidenceRef: "review:owner-approval-002",
    approval: { approvedAt: date, responsible: "owner@example.invalid", evidenceRef: "review:owner-approval-002" },
  };
  assertZodErrorAt(() => transitionEditorialRecord(verifiedRecord(), event), "editorialHistory.1.approval.approvalId");
});

test("rejects approval without responsible person", () => {
  const event = {
    transitionId: "transition-approve-003",
    from: "verified",
    to: "approved",
    at: date,
    actor: "owner@example.invalid",
    evidenceRef: "review:owner-approval-003",
    approval: { approvalId: "approval-003", approvedAt: date, evidenceRef: "review:owner-approval-003" },
  };
  assertZodErrorAt(() => transitionEditorialRecord(verifiedRecord(), event), "editorialHistory.1.approval.responsible");
});

test("rejects approval without evidence", () => {
  const event = {
    transitionId: "transition-approve-004",
    from: "verified",
    to: "approved",
    at: date,
    actor: "owner@example.invalid",
    evidenceRef: "review:owner-approval-004",
    approval: { approvalId: "approval-004", approvedAt: date, responsible: "owner@example.invalid" },
  };
  assertZodErrorAt(() => transitionEditorialRecord(verifiedRecord(), event), "editorialHistory.1.approval.evidenceRef");
});

test("rejects a source without consultation date", () => {
  const record = candidateRecord();
  delete record.provenance[0].consultedAt;
  assertIssueAt(editorialFieldsSchema.safeParse(record), "provenance.0.consultedAt");
});

test("rejects a transition whose source state does not match the record", () => {
  assert.throws(() => transitionEditorialRecord(candidateRecord(), {
    transitionId: "wrong-source-001",
    from: "verified",
    to: "approved",
    at: date,
    actor: "owner@example.invalid",
    evidenceRef: "review:wrong-source-001",
    approval: {
      approvalId: "approval-wrong-001",
      approvedAt: date,
      responsible: "owner@example.invalid",
      evidenceRef: "review:wrong-source-001",
    },
  }), /Transición rechazada: el registro está en candidate/u);
});

test("rejects published records without complete transition history", () => {
  assertIssueAt(
    editorialFieldsSchema.safeParse({ ...candidateRecord(), editorialStatus: "published" }),
    "editorialStatus",
    "no coincide con el historial",
  );
});

test("rejects claim_verified provenance without verification evidence", () => {
  const record = candidateRecord();
  record.provenance[0].verificationStatus = "claim_verified";
  assertIssueAt(editorialFieldsSchema.safeParse(record), "provenance.0.verificationEvidenceRef");
});

test("rejects null, empty, invalid, numeric, or missing consultedAt values", () => {
  for (const consultedAt of [null, "", "2026-02-30T12:00:00.000Z", 1_800_000_000_000, undefined]) {
    const result = sourceReferenceSchema.safeParse({
      ...candidateRecord().provenance[0],
      consultedAt,
    });
    assertIssueAt(result, "consultedAt");
  }
});

test("rejects null approval dates with the approval date issue", () => {
  const record = verifiedRecord();
  record.editorialStatus = "approved";
  record.editorialHistory.push({
    transitionId: "transition-approve-null",
    from: "verified",
    to: "approved",
    at: date,
    actor: "owner@example.invalid",
    evidenceRef: "review:approval-null",
    approval: {
      approvalId: "approval-null",
      approvedAt: null,
      responsible: "owner@example.invalid",
      evidenceRef: "review:approval-null",
    },
  });
  assertIssueAt(editorialFieldsSchema.safeParse(record), "editorialHistory.1.approval.approvedAt");
});

test("rejects empty, invalid, and numeric approval dates", () => {
  for (const approvedAt of ["", "2026-02-30T12:00:00.000Z", 1_800_000_000_000]) {
    const record = verifiedRecord();
    record.editorialStatus = "approved";
    record.editorialHistory.push({
      transitionId: "transition-approve-invalid-date",
      from: "verified",
      to: "approved",
      at: date,
      actor: "owner@example.invalid",
      evidenceRef: "review:approval-invalid-date",
      approval: {
        approvalId: "approval-invalid-date",
        approvedAt,
        responsible: "owner@example.invalid",
        evidenceRef: "review:approval-invalid-date",
      },
    });
    assertIssueAt(editorialFieldsSchema.safeParse(record), "editorialHistory.1.approval.approvedAt");
  }
});

test("rejects null and invalid event dates", () => {
  for (const at of [null, "", "not-a-date", 1_800_000_000_000]) {
    const record = candidateRecord();
    record.editorialStatus = "verified";
    record.provenance[0].verificationStatus = "claim_verified";
    record.provenance[0].verificationEvidenceRef = "review:verification-001";
    record.editorialHistory = [{
      transitionId: "transition-event-date",
      from: "candidate",
      to: "verified",
      at,
      actor: "reviewer@example.invalid",
      evidenceRef: "review:verification-001",
      verificationEvidenceRef: "review:verification-001",
    }];
    assertIssueAt(editorialFieldsSchema.safeParse(record), "editorialHistory.0.at");
  }
});

test("rejects sources consulted after verification", () => {
  const record = verifiedRecord();
  record.provenance[0].consultedAt = "2026-11-10T13:00:00.000Z";
  assertIssueAt(editorialFieldsSchema.safeParse(record), "provenance.0.consultedAt", "antes o en");
});

test("rejects approval earlier than verification", () => {
  const record = verifiedRecord();
  record.editorialStatus = "approved";
  record.editorialHistory.push({
    transitionId: "transition-approve-before-verify",
    from: "verified",
    to: "approved",
    at: "2026-11-10T11:00:00.000Z",
    actor: "owner@example.invalid",
    evidenceRef: "review:approval-before-verify",
    approval: {
      approvalId: "approval-before-verify",
      approvedAt: "2026-11-10T11:00:00.000Z",
      responsible: "owner@example.invalid",
      evidenceRef: "review:approval-before-verify",
    },
  });
  assertIssueAt(editorialFieldsSchema.safeParse(record), "editorialHistory.1.at", "precede");
});

test("rejects publication earlier than approval", () => {
  const record = approvedRecord();
  record.editorialStatus = "published";
  record.editorialHistory.push({
    transitionId: "transition-publish-before-approval",
    from: "approved",
    to: "published",
    at: "2026-11-10T11:00:00.000Z",
    actor: "publisher@example.invalid",
    evidenceRef: "review:publication-before-approval",
    publicationChecks: ["record_validated", "sources_verified", "owner_approved", "publication_reviewed"],
  });
  assertIssueAt(editorialFieldsSchema.safeParse(record), "editorialHistory.2.at", "precede");
});

test("rejects repeated transition identifiers", () => {
  const record = publishedRecord();
  record.editorialHistory[2].transitionId = record.editorialHistory[0].transitionId;
  assertIssueAt(editorialFieldsSchema.safeParse(record), "editorialHistory.2.transitionId", "identificador único");
});

test("rejects duplicate transition events even when their identifiers differ", () => {
  const record = publishedRecord();
  record.editorialHistory.push({ ...record.editorialHistory[2], transitionId: "transition-publish-duplicate" });
  const result = editorialFieldsSchema.safeParse(record);
  assertIssueAt(result, "editorialHistory.3", "repetir el mismo evento");
});

test("rejects evidence references outside the supported syntax", () => {
  const source = { ...candidateRecord().provenance[0], verificationStatus: "claim_verified", verificationEvidenceRef: "missing-evidence" };
  assertIssueAt(sourceReferenceSchema.safeParse(source), "verificationEvidenceRef");
});

test("rejects unknown provenance properties rather than silently stripping them", () => {
  const result = sourceReferenceSchema.safeParse({ ...candidateRecord().provenance[0], privateNote: "unexpected" });
  assertIssueAt(result, "", "Unrecognized key");
});
