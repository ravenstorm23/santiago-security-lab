import { courseSchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";

export const courses = validateRecords("src/data/courses.ts", courseSchema, []);
