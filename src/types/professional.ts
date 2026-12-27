import type { z } from "astro/zod";

import type {
  courseSchema,
  educationSchema,
  officialCertificationSchema,
  professionalSkillSchema,
  profileSchema,
  skillBadgeSchema,
  technologySchema,
  workExperienceSchema,
} from "../schemas/professional";
import type { editorialFieldsSchema, sourceReferenceSchema } from "../schemas/editorial";

export type SourceReference = z.infer<typeof sourceReferenceSchema>;
export type EditorialRecord = z.infer<typeof editorialFieldsSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type WorkExperience = z.infer<typeof workExperienceSchema>;
export type Education = z.infer<typeof educationSchema>;
export type OfficialCertification = z.infer<typeof officialCertificationSchema>;
export type Course = z.infer<typeof courseSchema>;
export type SkillBadge = z.infer<typeof skillBadgeSchema>;
export type Technology = z.infer<typeof technologySchema>;
export type ProfessionalSkill = z.infer<typeof professionalSkillSchema>;
export type TechnologyCategory = Technology["category"];
export type ProfessionalSkillCategory = ProfessionalSkill["category"];
