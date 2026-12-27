import type { z } from "astro/zod";

import type { blogSchema, projectSchema, researchNoteSchema } from "../schemas/content";

export type ProjectRecord = z.infer<typeof projectSchema>;
export type BlogRecord = z.infer<typeof blogSchema>;
export type ResearchNoteRecord = z.infer<typeof researchNoteSchema>;
