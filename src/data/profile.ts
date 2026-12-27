import { profileSchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";

export const profileRecords = validateRecords("src/data/profile.ts", profileSchema, []);
