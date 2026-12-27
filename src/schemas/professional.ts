import { z } from "astro/zod";

import { editorialFieldsSchema } from "./editorial";

const nonEmptyText = z.string().trim().min(1);
const monthDate = z.string().regex(/^\d{4}-(?:0[1-9]|1[0-2])$/u);
const fullDate = z.iso.date();
const datePrecision = z.union([monthDate, fullDate]);
const optionalDate = datePrecision.optional();
const httpsUrl = z.url({ protocol: /^https$/ });
const approvedPublicAsset = z.string().regex(/^\/(?!\/)[A-Za-z0-9/_-]+\.(?:png|svg|webp)$/u);

function daysInMonth(value: string): number {
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  if (month === 2) {
    return year % 400 === 0 || (year % 4 === 0 && year % 100 !== 0) ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/**
 * A month-precision date represents the full calendar month. Mixed-precision
 * ranges are rejected only when their possible date intervals cannot overlap
 * in chronological order; no day is assigned to a month-only value.
 */
const hasReversedDateRange = (startDate: string, endDate: string): boolean => {
  const earliestStart = startDate.length === 7 ? `${startDate}-01` : startDate;
  const latestEnd = endDate.length === 7 ? `${endDate}-${daysInMonth(endDate)}` : endDate;
  return latestEnd < earliestStart;
};

export const profileSchema = editorialFieldsSchema.extend({
  name: nonEmptyText,
  headline: nonEmptyText.optional(),
  summary: nonEmptyText.optional(),
  interests: z.array(nonEmptyText).default([]),
  careerGoal: nonEmptyText.optional(),
  contactEmail: z.email().optional(),
  linkedInUrl: httpsUrl.optional(),
  githubUrl: httpsUrl.optional(),
  googleSkillsUrl: httpsUrl.optional(),
}).strict();

export const workExperienceSchema = editorialFieldsSchema.extend({
  employer: nonEmptyText,
  title: nonEmptyText,
  location: nonEmptyText.optional(),
  startDate: datePrecision,
  endDate: datePrecision.optional(),
  responsibilities: z.array(nonEmptyText).min(1),
  technologyRefs: z.array(nonEmptyText).default([]),
}).strict().superRefine((record, context) => {
  if (record.endDate && hasReversedDateRange(record.startDate, record.endDate)) {
    context.addIssue({ code: "custom", path: ["endDate"], message: "La fecha final no puede preceder a la inicial." });
  }
});

export const educationSchema = editorialFieldsSchema.extend({
  institution: nonEmptyText,
  program: nonEmptyText,
  location: nonEmptyText.optional(),
  startDate: datePrecision,
  endDate: datePrecision.optional(),
  status: z.enum(["in_progress", "completed"]),
  currentSemester: nonEmptyText.optional(),
  expectedCompletionYear: z.string().regex(/^\d{4}$/u).optional(),
}).strict().superRefine((record, context) => {
  if (record.endDate && hasReversedDateRange(record.startDate, record.endDate)) {
    context.addIssue({ code: "custom", path: ["endDate"], message: "La fecha final no puede preceder a la inicial." });
  }
});

export const officialCertificationSchema = editorialFieldsSchema.extend({
  name: nonEmptyText,
  issuer: nonEmptyText,
  issuedAt: optionalDate,
  description: nonEmptyText.optional(),
  verificationUrl: httpsUrl.optional(),
  approvedAsset: approvedPublicAsset.optional(),
}).strict();

export const courseSchema = editorialFieldsSchema.extend({
  name: nonEmptyText,
  institution: nonEmptyText,
  completedAt: optionalDate,
  description: nonEmptyText.optional(),
  evidenceUrl: httpsUrl.optional(),
}).strict();

export const skillBadgeSchema = editorialFieldsSchema.extend({
  name: nonEmptyText,
  issuer: nonEmptyText,
  issuedAt: optionalDate,
  verificationUrl: httpsUrl.optional(),
  approvedAsset: approvedPublicAsset.optional(),
}).strict();

export const technologySchema = editorialFieldsSchema.extend({
  name: nonEmptyText,
  category: z.enum([
    "security_platforms",
    "network_security",
    "security_operations",
    "cloud_security",
    "programming_development",
    "identity_it",
    "automation_ai",
  ]),
}).strict();

export const professionalSkillSchema = editorialFieldsSchema.extend({
  name: nonEmptyText,
  category: z.enum(["problem_solving", "analysis", "communication", "incident_management"]),
}).strict();
