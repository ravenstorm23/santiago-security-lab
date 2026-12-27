import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

import config from "../astro.config.mjs";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.join(projectRoot, "..", "dist");
const htmlPath = path.join(distPath, "index.html");
const expectedBase = "/santiago-security-lab";
const expectedRoutes = [
  "index.html",
  "about/index.html",
  "experience/index.html",
  "security-arsenal/index.html",
  "certifications/index.html",
  "projects/index.html",
  "contact/index.html",
  "blog/index.html",
  "cve-intelligence/index.html",
];

assert.equal(config.site, "https://ravenstorm23.github.io", "site debe apuntar al dominio de GitHub Pages");
assert.equal(config.base, expectedBase, "base debe coincidir con el nombre del repositorio");
assert.equal(config.output, "static", "La salida debe ser estática");
for (const route of expectedRoutes) {
  const routePath = path.join(distPath, route);
  await access(routePath);
  const routeHtml = await readFile(routePath, "utf8");
  assert.match(routeHtml, /<html lang="es">/u, `${route} debe declarar el idioma del documento`);
  assert.match(routeHtml, /<main id="contenido"/u, `${route} debe ofrecer un contenido principal navegable`);
  assert.match(routeHtml, /<link rel="canonical" href="https:\/\/ravenstorm23\.github\.io\/santiago-security-lab\//u, `${route} debe publicar una URL canónica bajo la ruta base`);
}

const sitemapPath = path.join(distPath, "sitemap.xml");
const robotsPath = path.join(distPath, "robots.txt");
await access(sitemapPath);
await access(robotsPath);
const sitemap = await readFile(sitemapPath, "utf8");
const robots = await readFile(robotsPath, "utf8");
assert.match(sitemap, /<urlset/u, "sitemap.xml debe ser XML de sitemap");
assert.match(sitemap, /https:\/\/ravenstorm23\.github\.io\/santiago-security-lab\/blog\//u, "El sitemap debe incluir la ruta base del blog");
assert.match(sitemap, /https:\/\/ravenstorm23\.github\.io\/santiago-security-lab\/cve-intelligence\//u, "El sitemap debe incluir CVE Intelligence");
assert.match(robots, /Sitemap: https:\/\/ravenstorm23\.github\.io\/santiago-security-lab\/sitemap\.xml/u, "robots.txt debe apuntar al sitemap correcto");

const html = await readFile(htmlPath, "utf8");
assert.match(html, /<html lang="es">/u, "El HTML debe declarar su idioma");
assert.match(html, /SANTIAGO/u, "La página inicial debe estar en la salida estática");
assert.match(html, /\/santiago-security-lab\//u, "Los recursos deben respetar la ruta base de GitHub Pages");
for (const label of ["Perfil profesional", "Experiencia", "Arsenal de seguridad", "Credenciales", "Proyectos", "Contacto", "Blog", "CVE Intel"]) {
  assert.ok(html.includes(label), `La navegación debe incluir la sección ${label}`);
}

const outputFiles = await readdir(distPath, { recursive: true });
assert.ok(outputFiles.some((file) => file.endsWith(".css")), "La hoja de estilos debe quedar en dist");

console.log(`Nueve rutas estáticas, sitemap.xml y robots.txt verificados bajo ${distPath}`);
