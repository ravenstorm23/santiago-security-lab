import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";

import "./data/validate";
import { blogSchema, projectSchema, researchNoteSchema } from "./schemas/content";

const blog = defineCollection({
  loader: glob({ base: "./src/content/blog", pattern: "**/*.md" }),
  schema: blogSchema,
});

const projects = defineCollection({
  loader: glob({ base: "./src/content/projects", pattern: "**/*.md" }),
  schema: projectSchema,
});

const research = defineCollection({
  loader: glob({ base: "./src/content/research", pattern: "**/*.md" }),
  schema: researchNoteSchema,
});

export const collections = { blog, projects, research };
