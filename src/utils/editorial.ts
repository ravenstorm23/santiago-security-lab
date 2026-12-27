import { getCollection } from "astro:content";

export { getPublishedRecords } from "./published";

export async function getPublishedProjects() {
  return getCollection("projects", ({ data }) => data.editorialStatus === "published");
}

export async function getPublishedArticles() {
  return getCollection("blog", ({ data }) => data.editorialStatus === "published");
}

export async function getPublishedResearchNotes() {
  return getCollection("research", ({ data }) => data.editorialStatus === "published");
}
