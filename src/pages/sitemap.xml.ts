import type { APIRoute } from "astro";

import { getPublishedArticles } from "../utils/editorial";

const staticRoutes = [
  "",
  "about/",
  "experience/",
  "security-arsenal/",
  "certifications/",
  "projects/",
  "contact/",
  "blog/",
  "research/",
  "cve-intelligence/",
];

function escapeXml(value: string): string {
  return value.replace(/[<>&"']/gu, (character) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    '"': "&quot;",
    "'": "&apos;",
  })[character] ?? character);
}

export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error("astro.config.mjs debe definir site para generar el sitemap.");
  const rawBase = import.meta.env.BASE_URL;
  const base = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
  const articleRecords = await getPublishedArticles();
  const locations = [
    ...staticRoutes.map((route) => new URL(`${base}${route}`, site).href),
    ...articleRecords.map((article) => new URL(`${base}blog/${article.id}/`, site).href),
  ];
  const entries = locations.map((location) => `  <url><loc>${escapeXml(location)}</loc></url>`).join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;

  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
