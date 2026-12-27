import { educationSchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";

export const education = validateRecords("src/data/education.ts", educationSchema, []);
