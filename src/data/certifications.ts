import { officialCertificationSchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";

export const certifications = validateRecords("src/data/certifications.ts", officialCertificationSchema, []);
