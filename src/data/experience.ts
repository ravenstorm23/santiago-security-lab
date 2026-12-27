import { workExperienceSchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";

export const workExperience = validateRecords("src/data/experience.ts", workExperienceSchema, []);
