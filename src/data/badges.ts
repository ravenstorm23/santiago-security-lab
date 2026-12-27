import { skillBadgeSchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";

export const badges = validateRecords("src/data/badges.ts", skillBadgeSchema, []);
