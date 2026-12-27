import { technologySchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";

export const technologies = validateRecords("src/data/technologies.ts", technologySchema, []);
