import assert from "node:assert/strict";
import test from "node:test";

import {
  courseSchema,
  educationSchema,
  officialCertificationSchema,
  professionalSkillSchema,
  profileSchema,
  skillBadgeSchema,
  technologySchema,
  workExperienceSchema,
} from "../src/schemas/professional.ts";
import { blogSchema, projectSchema, researchNoteSchema } from "../src/schemas/content.ts";
import { getPublishedRecords } from "../src/utils/published.ts";
import { transitionEditorialRecord } from "../src/utils/editorial-state.ts";
import { validateRecords } from "../src/utils/validate-data.ts";
import { profileRecords } from "../src/data/profile.ts";
import { workExperience } from "../src/data/experience.ts";
import { education } from "../src/data/education.ts";
import { certifications } from "../src/data/certifications.ts";
import { courses } from "../src/data/courses.ts";
import { badges } from "../src/data/badges.ts";
import { technologies } from "../src/data/technologies.ts";
import { professionalSkills } from "../src/data/professional-skills.ts";

const source = {
  sourceType: "owner_provided",
  sourceLabel: "Fixture técnica de prueba (no corresponde a una persona real)",
  consultedAt: "2026-11-10T12:00:00.000Z",
  verificationStatus: "source_accessible",
  fieldsSupported: ["name"],
};
const editorial = { editorialStatus: "candidate", provenance: [source], editorialHistory: [] };
const fixtureNotice = "Datos ficticios usados solo para validar los esquemas; no describen al titular.";

function assertIssueAt(result, expectedPath) {
  assert.equal(result.success, false, "Se esperaba que la validación rechazara el registro.");
  assert.ok(
    result.error.issues.some((issue) => issue.path.join(".") === expectedPath),
    `No se encontró el issue esperado en ${expectedPath}: ${JSON.stringify(result.error.issues)}`,
  );
}

test("validates professional entity schemas with explicitly fictional test records", () => {
  const fixtures = [
    [profileSchema, { ...editorial, name: `Example Profile — ${fixtureNotice}` }],
    [workExperienceSchema, { ...editorial, employer: "Example Org", title: "Example Role", startDate: "2026-01", responsibilities: [fixtureNotice] }],
    [educationSchema, { ...editorial, institution: "Example School", program: "Example Program", startDate: "2026-01", status: "in_progress" }],
    [officialCertificationSchema, { ...editorial, name: "Example Certification", issuer: "Example Issuer" }],
    [courseSchema, { ...editorial, name: "Example Course", institution: "Example Institution" }],
    [skillBadgeSchema, { ...editorial, name: "Example Badge", issuer: "Example Issuer" }],
    [technologySchema, { ...editorial, name: "Example Technology", category: "cloud_security" }],
    [professionalSkillSchema, { ...editorial, name: "Example Skill", category: "analysis" }],
  ];

  for (const [schema, record] of fixtures) assert.equal(schema.safeParse(record).success, true);
});

function verifiedEditorialRecord(sourceOverrides = {}) {
  const provenance = [{
    ...source,
    sourceId: "source-001",
    sourceUrl: "https://example.com/evidence",
    verificationStatus: "claim_verified",
    verificationEvidenceRef: "review:source-001",
    ...sourceOverrides,
  }];
  return transitionEditorialRecord({
    editorialStatus: "candidate",
    provenance,
    editorialHistory: [],
  }, {
    transitionId: "transition-verify-001",
    from: "candidate",
    to: "verified",
    at: "2026-11-10T12:00:00.000Z",
    actor: "reviewer@example.invalid",
    evidenceRef: "review:source-001",
    verificationEvidenceRef: "review:source-001",
  });
}

function approvedEditorialRecord() {
  const verified = verifiedEditorialRecord();
  return transitionEditorialRecord(verified, {
    transitionId: "transition-approve-001",
    from: "verified",
    to: "approved",
    at: "2026-11-10T12:00:00.000Z",
    actor: "owner@example.invalid",
    evidenceRef: "review:approval-001",
    approval: {
      approvalId: "approval-001",
      approvedAt: "2026-11-10T12:00:00.000Z",
      responsible: "owner@example.invalid",
      evidenceRef: "review:approval-001",
    },
  });
}

function publishEditorialRecord(record) {
  return transitionEditorialRecord(record, {
    transitionId: "transition-publish-001",
    from: "approved",
    to: "published",
    at: "2026-11-10T12:00:00.000Z",
    actor: "publisher@example.invalid",
    evidenceRef: "review:publication-001",
    publicationChecks: ["record_validated", "sources_verified", "owner_approved", "publication_reviewed"],
  });
}

function makeBlogRecord(editorialRecord, overrides = {}) {
  return {
    ...editorialRecord,
    title: "Example article",
    description: fixtureNotice,
    pubDate: "2026-11-10",
    category: "security-research",
    claims: [],
    references: [],
    ...overrides,
  };
}

function makeResearchRecord(editorialRecord, overrides = {}) {
  return {
    ...editorialRecord,
    title: "Example research note",
    summary: fixtureNotice,
    topic: ["test"],
    authorRelation: "shared",
    originalUrl: { relation: "origin_only", url: "https://example.com/original" },
    claims: [],
    references: [],
    ...overrides,
  };
}

const verifiedClaim = { claimId: "claim-001", statement: "Fictional, verifiable claim." };
const verifiedReference = {
  referenceId: "reference-001",
  kind: "claim_support",
  title: "Verified source",
  url: "https://example.com/evidence",
  sourceId: "source-001",
  claimIds: [verifiedClaim.claimId],
};

test("blog and research publish informational references without treating them as evidence", () => {
  const editorialRecord = publishEditorialRecord(approvedEditorialRecord());
  const blog = blogSchema.safeParse(makeBlogRecord(editorialRecord, {
    references: [{ referenceId: "reference-info-001", kind: "informational", title: "Background reading", url: "https://example.com/background" }],
  }));
  const research = researchNoteSchema.safeParse(makeResearchRecord(editorialRecord, {
    originalUrl: { relation: "origin_only", url: "https://example.com/original" },
    references: [{ referenceId: "reference-info-001", kind: "informational", title: "Background reading", url: "https://example.com/background" }],
  }));

  assert.equal(blog.success, true);
  assert.equal(research.success, true);
});

test("blog and research publish claims only through linked verified provenance", () => {
  const editorialRecord = publishEditorialRecord(approvedEditorialRecord());
  const blog = blogSchema.safeParse(makeBlogRecord(editorialRecord, {
    claims: [verifiedClaim],
    references: [verifiedReference],
  }));
  const research = researchNoteSchema.safeParse(makeResearchRecord(editorialRecord, {
    claims: [verifiedClaim],
    references: [verifiedReference],
  }));

  assert.equal(blog.success, true);
  assert.equal(research.success, true);
});

test("blog and research preserve candidate, verified, and approved states", () => {
  const candidate = { ...editorial, provenance: [{ ...source }] };
  const verified = verifiedEditorialRecord();
  const approved = approvedEditorialRecord();

  for (const record of [candidate, verified, approved]) {
    assert.equal(blogSchema.safeParse(makeBlogRecord(record)).success, true);
    assert.equal(researchNoteSchema.safeParse(makeResearchRecord(record)).success, true);
  }
});

test("blog and research require an explicit claims array", () => {
  const record = { ...editorial, title: "Example", description: fixtureNotice, pubDate: "2026-11-10", category: "security-research" };
  const blog = blogSchema.safeParse({ ...record, references: [] });
  const research = researchNoteSchema.safeParse({
    ...editorial,
    title: "Example",
    summary: fixtureNotice,
    topic: ["test"],
    authorRelation: "unknown",
    originalUrl: { relation: "origin_only", url: "https://example.com/original" },
  });

  assertIssueAt(blog, "claims");
  assertIssueAt(research, "claims");
});

test("rejects claim-support references without complete or matching source and claim IDs", () => {
  const editorialRecord = publishEditorialRecord(approvedEditorialRecord());
  const cases = [
    { name: "missing sourceId", reference: { ...verifiedReference, sourceId: undefined }, path: "references.0.sourceId" },
    { name: "missing claimIds", reference: { ...verifiedReference, claimIds: undefined }, path: "references.0.claimIds" },
    { name: "empty claimIds", reference: { ...verifiedReference, claimIds: [] }, path: "references.0.claimIds" },
    { name: "unknown sourceId", reference: { ...verifiedReference, sourceId: "source-missing" }, path: "references.0.sourceId" },
    { name: "unknown claimId", reference: { ...verifiedReference, claimIds: ["claim-missing"] }, path: "references.0.claimIds.0" },
    { name: "URL does not match linked source", reference: { ...verifiedReference, url: "https://example.com/other" }, path: "references.0.url" },
    { name: "informational reference with support fields", reference: { ...verifiedReference, kind: "informational" }, path: "references.0" },
  ];

  for (const schema of [blogSchema, researchNoteSchema]) {
    for (const { name, reference, path } of cases) {
      const record = schema === blogSchema
        ? makeBlogRecord(editorialRecord, { claims: [verifiedClaim], references: [reference] })
        : makeResearchRecord(editorialRecord, { claims: [verifiedClaim], references: [reference] });
      const result = schema.safeParse(record);
      assert.equal(result.success, false, name);
      assert.ok(result.error.issues.some((issue) => issue.path.join(".").startsWith(path)), name);
    }
  }
});

test("rejects duplicate claim and reference identifiers", () => {
  const editorialRecord = publishEditorialRecord(approvedEditorialRecord());
  const duplicateClaims = blogSchema.safeParse(makeBlogRecord(editorialRecord, {
    claims: [verifiedClaim, { ...verifiedClaim, statement: "Duplicate ID." }],
    references: [verifiedReference],
  }));
  assertIssueAt(duplicateClaims, "claims.1.claimId");

  const duplicateReferences = blogSchema.safeParse(makeBlogRecord(editorialRecord, {
    claims: [verifiedClaim],
    references: [verifiedReference, { ...verifiedReference, title: "Duplicate reference ID" }],
  }));
  assertIssueAt(duplicateReferences, "references.1.referenceId");
});

test("rejects accessible provenance and conflicting reference classifications", () => {
  const editorialRecord = publishEditorialRecord(approvedEditorialRecord());
  const accessibleEditorial = {
    ...editorialRecord,
    provenance: editorialRecord.provenance.map((item) => ({ ...item, verificationStatus: "source_accessible" })),
  };
  const unsupportedBlog = blogSchema.safeParse(makeBlogRecord(accessibleEditorial, {
    claims: [verifiedClaim],
    references: [verifiedReference],
  }));
  assert.equal(unsupportedBlog.success, false);

  const contradictoryReference = blogSchema.safeParse(makeBlogRecord(editorialRecord, {
    claims: [verifiedClaim],
    references: [
      { referenceId: "reference-info-001", kind: "informational", title: "Context", url: verifiedReference.url },
      verifiedReference,
    ],
  }));
  assertIssueAt(contradictoryReference, "references.1.url");
});

test("research originalUrl is informational by default and requires explicit verified links to support claims", () => {
  const editorialRecord = publishEditorialRecord(approvedEditorialRecord());
  const originOnly = researchNoteSchema.safeParse(makeResearchRecord(editorialRecord, {
    claims: [verifiedClaim],
    originalUrl: { relation: "origin_only", url: "https://example.com/original" },
  }));
  assertIssueAt(originOnly, "claims.0.claimId");

  const linkedOriginal = researchNoteSchema.safeParse(makeResearchRecord(editorialRecord, {
    claims: [verifiedClaim],
    originalUrl: {
      relation: "claim_support",
      url: "https://example.com/evidence",
      sourceId: "source-001",
      claimIds: [verifiedClaim.claimId],
    },
  }));
  assert.equal(linkedOriginal.success, true);

  const invalidOriginal = researchNoteSchema.safeParse(makeResearchRecord(editorialRecord, {
    claims: [verifiedClaim],
    originalUrl: {
      relation: "claim_support",
      url: "https://example.com/evidence",
      sourceId: "source-missing",
      claimIds: [verifiedClaim.claimId],
    },
  }));
  assertIssueAt(invalidOriginal, "originalUrl.sourceId");
});

test("editorial transitions do not bypass content-level reference validation", () => {
  const approved = approvedEditorialRecord();
  const blogAtApproval = makeBlogRecord(approved, {
    claims: [verifiedClaim],
    references: [{ ...verifiedReference, sourceId: "source-missing" }],
  });
  const transitioned = publishEditorialRecord(blogAtApproval);

  assert.equal(transitioned.editorialStatus, "published");
  assertIssueAt(blogSchema.safeParse(transitioned), "references.0.sourceId");
});

test("reports the source module and field for invalid professional data", () => {
  assert.throws(
    () => validateRecords("src/data/profile.ts", profileSchema, [{ ...editorial }]),
    /src\/data\/profile\.ts\[0\].*name/u,
  );
});

test("public filter excludes candidate records", () => {
  const candidate = { ...editorial, name: "Pending fixture" };
  const verified = transitionEditorialRecord(
    {
      ...candidate,
      provenance: [{ ...source, verificationStatus: "claim_verified", verificationEvidenceRef: "review:source-001" }],
    },
    {
      transitionId: "transition-verify-001",
      from: "candidate",
      to: "verified",
      at: "2026-11-10T12:00:00.000Z",
      actor: "reviewer@example.invalid",
      evidenceRef: "review:source-001",
      verificationEvidenceRef: "review:source-001",
    },
  );
  const approved = transitionEditorialRecord(verified, {
    transitionId: "transition-approve-001",
    from: "verified",
    to: "approved",
    at: "2026-11-10T12:00:00.000Z",
    actor: "owner@example.invalid",
    evidenceRef: "review:approval-001",
    approval: {
      approvalId: "approval-001",
      approvedAt: "2026-11-10T12:00:00.000Z",
      responsible: "owner@example.invalid",
      evidenceRef: "review:approval-001",
    },
  });
  const published = transitionEditorialRecord(approved, {
    transitionId: "transition-publish-001",
    from: "approved",
    to: "published",
    at: "2026-11-10T12:00:00.000Z",
    actor: "publisher@example.invalid",
    evidenceRef: "review:publication-001",
    publicationChecks: ["record_validated", "sources_verified", "owner_approved", "publication_reviewed"],
  });
  const records = [candidate, { ...published, name: "Approved fixture" }];
  assert.deepEqual(
    getPublishedRecords("tests/fixtures/professional", profileSchema, records).map(({ name }) => name),
    ["Approved fixture"],
  );
});

test("published portfolio data is populated, provenance-backed, and keeps credential types distinct", () => {
  for (const records of [profileRecords, workExperience, education, certifications, courses, technologies]) {
    assert.ok(records.length > 0);
    for (const record of records) {
      assert.equal(record.editorialStatus, "published");
      assert.ok(record.provenance.length > 0);
      assert.ok(record.provenance.every((item) => item.sourceLabel && item.consultedAt && item.verificationStatus && item.verificationEvidenceRef));
      assert.deepEqual(record.editorialHistory.map((event) => event.to), ["verified", "approved", "published"]);
    }
  }
  assert.deepEqual(badges, []);
  assert.deepEqual(professionalSkills, []);
  assert.ok(certifications.some(({ name, issuedAt }) => name.includes("AZ-900") && issuedAt === "2026-09-26"));
  assert.ok(certifications.some(({ name, issuer, issuedAt }) => name === "Fortinet Certified Associate in Cybersecurity (FCA)" && issuer === "Fortinet" && issuedAt === "2026-02-22"));
  assert.ok(certifications.some(({ name, issuer, issuedAt }) => name === "Fortinet Certified Fundamentals in Cybersecurity (FCF)" && issuer === "Fortinet" && issuedAt === "2026-01-19"));
  assert.ok(courses.some(({ name, completedAt }) => name.includes("Azure") && completedAt === "2025-09"));
  assert.ok(courses.some(({ name }) => name === "Cloud Security Fundamentals"));
  assert.ok(!certifications.some(({ name }) => name === "Cloud Security Fundamentals"));
  assert.ok(!JSON.stringify([profileRecords, workExperience, education, certifications, courses]).includes("Cibest"));
  assert.ok(!JSON.stringify([profileRecords, workExperience, education, certifications, courses]).match(/\+57\s?\d|\b\d{8,12}\b/u));
});

test("rejects null values in required professional fields", () => {
  assertIssueAt(profileSchema.safeParse({ ...editorial, name: null }), "name");
  assertIssueAt(
    workExperienceSchema.safeParse({ ...editorial, employer: "Example Org", title: "Example Role", startDate: null, responsibilities: [fixtureNotice] }),
    "startDate",
  );
});

test("rejects incomplete professional provenance", () => {
  assertIssueAt(profileSchema.safeParse({ editorialStatus: "candidate", provenance: [], name: "Example" }), "provenance");
  const { consultedAt: _consultedAt, ...incompleteSource } = source;
  assertIssueAt(profileSchema.safeParse({ ...editorial, provenance: [incompleteSource], name: "Example" }), "provenance.0.consultedAt");
});

test("rejects invalid professional dates and editorial states", () => {
  assertIssueAt(
    workExperienceSchema.safeParse({ ...editorial, employer: "Example Org", title: "Example Role", startDate: "2026-13", responsibilities: [fixtureNotice] }),
    "startDate",
  );
  assertIssueAt(profileSchema.safeParse({ ...editorial, name: "Example", editorialStatus: "published" }), "editorialStatus");
});

test("compares professional date ranges according to their precision", () => {
  const schemas = [
    {
      name: "work experience",
      schema: workExperienceSchema,
      fields: { employer: "Example Org", title: "Example Role", responsibilities: [fixtureNotice] },
    },
    {
      name: "education",
      schema: educationSchema,
      fields: { institution: "Example School", program: "Example Program", status: "completed" },
    },
  ];
  const cases = [
    { name: "rejects reversed daily dates within a month", startDate: "2026-11-30", endDate: "2026-11-01", valid: false },
    { name: "accepts ordered daily dates within a month", startDate: "2026-11-01", endDate: "2026-11-30", valid: true },
    { name: "rejects reversed month-precision dates", startDate: "2026-12", endDate: "2026-11", valid: false },
    { name: "accepts ordered month-precision dates", startDate: "2026-10", endDate: "2026-11", valid: true },
    { name: "accepts ordered daily dates across months", startDate: "2026-10-31", endDate: "2026-11-01", valid: true },
    { name: "accepts a daily start and overlapping month end", startDate: "2026-11-30", endDate: "2026-11", valid: true },
    { name: "accepts an overlapping month start and daily end", startDate: "2026-11", endDate: "2026-11-01", valid: true },
    { name: "rejects a daily end before a month-precision start", startDate: "2026-11", endDate: "2026-10-31", valid: false },
    { name: "rejects a daily start after a month-precision end", startDate: "2026-12-01", endDate: "2026-11", valid: false },
  ];

  for (const { name, schema, fields } of schemas) {
    for (const { name: caseName, startDate, endDate, valid } of cases) {
      const result = schema.safeParse({ ...editorial, ...fields, startDate, endDate });
      assert.equal(result.success, valid, `${name}: ${caseName}`);
      if (!valid) assertIssueAt(result, "endDate");
    }
  }
});

test("rejects unexpected professional properties instead of stripping them", () => {
  const result = profileSchema.safeParse({ ...editorial, name: "Example", extraPrivateField: "unexpected" });
  assertIssueAt(result, "");
});

test("content date fields reject null and malformed values while optional dates remain optional", () => {
  const projectBase = { ...editorial, title: "Example Project" };
  assert.equal(projectSchema.safeParse(projectBase).success, true);
  assertIssueAt(projectSchema.safeParse({ ...projectBase, startDate: null }), "startDate");

  const blogBase = {
    ...editorial,
    title: "Example Article",
    description: fixtureNotice,
    pubDate: "2026-11-10",
    category: "cloud-security",
    claims: [],
    references: [],
  };
  assert.equal(blogSchema.safeParse(blogBase).success, true);
  assertIssueAt(blogSchema.safeParse({ ...blogBase, pubDate: null }), "pubDate");

  const researchBase = {
    ...editorial,
    title: "Example Research Note",
    summary: fixtureNotice,
    topic: ["test"],
    authorRelation: "unknown",
    originalUrl: { relation: "origin_only", url: "https://example.com/original" },
    claims: [],
  };
  assert.equal(researchNoteSchema.safeParse(researchBase).success, true);
  assertIssueAt(researchNoteSchema.safeParse({ ...researchBase, pubDate: "2026-02-30" }), "pubDate");
});
