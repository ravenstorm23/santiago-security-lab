import { professionalSkillSchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";

export const professionalSkills = validateRecords("src/data/professional-skills.ts", professionalSkillSchema, []);
