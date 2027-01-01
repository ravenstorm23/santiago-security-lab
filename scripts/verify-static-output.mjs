import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

import config from "../astro.config.mjs";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.join(projectRoot, "..", "dist");
const htmlPath = path.join(distPath, "index.html");
const expectedBase = "/santiago-taborda-valencia";
const expectedRoutes = [
  "index.html",
  "about/index.html",
  "experience/index.html",
  "security-arsenal/index.html",
  "certifications/index.html",
  "projects/index.html",
  "contact/index.html",
  "blog/index.html",
  "research/index.html",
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
  assert.match(routeHtml, /<link rel="canonical" href="https:\/\/ravenstorm23\.github\.io\/santiago-taborda-valencia\//u, `${route} debe publicar una URL canónica bajo la ruta base`);
}

const sitemapPath = path.join(distPath, "sitemap.xml");
const robotsPath = path.join(distPath, "robots.txt");
await access(sitemapPath);
await access(robotsPath);
const sitemap = await readFile(sitemapPath, "utf8");
const robots = await readFile(robotsPath, "utf8");
assert.match(sitemap, /<urlset/u, "sitemap.xml debe ser XML de sitemap");
assert.match(sitemap, /https:\/\/ravenstorm23\.github\.io\/santiago-taborda-valencia\/blog\//u, "El sitemap debe incluir la ruta base del blog");
assert.match(sitemap, /https:\/\/ravenstorm23\.github\.io\/santiago-taborda-valencia\/cve-intelligence\//u, "El sitemap debe incluir CVE Intelligence");
assert.match(robots, /Sitemap: https:\/\/ravenstorm23\.github\.io\/santiago-taborda-valencia\/sitemap\.xml/u, "robots.txt debe apuntar al sitemap correcto");

const html = await readFile(htmlPath, "utf8");
const contactHtml = await readFile(path.join(distPath, "contact", "index.html"), "utf8");
const projectsHtml = await readFile(path.join(distPath, "projects", "index.html"), "utf8");
assert.match(html, /<html lang="es">/u, "El HTML debe declarar su idioma");
assert.match(html, /Santiago/u, "La página inicial debe estar en la salida estática");
assert.match(html, /\/santiago-taborda-valencia\//u, "Los recursos deben respetar la ruta base de GitHub Pages");
for (const label of ["Inicio", "Trayectoria", "Trabajo", "Contacto"]) {
  assert.ok(html.includes(label), `La navegación debe incluir la sección ${label}`);
}

const outputFiles = await readdir(distPath, { recursive: true });
assert.ok(outputFiles.some((file) => file.endsWith(".css")), "La hoja de estilos debe quedar en dist");
assert.match(html, /Santiago[\s\S]*Taborda Valencia/u, "La portada debe mostrar el nombre profesional completo");
assert.match(html, /Antimalware, Endpoint Security and Runtime Protection/u, "La portada debe mostrar el enfoque profesional");
assert.doesNotMatch(html, /ENFOQUE PROFESIONAL|01 \/ 04|signal-grid/u, "La portada no debe mostrar el panel decorativo anterior");
assert.match(html, /<title>Santiago Taborda Valencia \| Cybersecurity Professional<\/title>/u, "La portada debe usar el título SEO solicitado");
assert.match(contactHtml, /addammyers@gmail\.com/u, "La página de contacto debe incluir el correo aprobado");
assert.doesNotMatch(html, /Santiago Security Lab/u, "La marca genérica anterior no debe aparecer en portada");
assert.match(projectsHtml, /Signa/u, "El proyecto Signa debe aparecer en la sección pública de proyectos");
assert.doesNotMatch(projectsHtml, /CuidApp/u, "CuidApp debe quedar fuera de los proyectos públicos");
assert.doesNotMatch(projectsHtml, /Cibest|Bancolombia|\+57\s?\d/u, "Los proyectos públicos deben excluir datos internos y teléfonos");
assert.match(await readFile(path.join(distPath, "certifications", "index.html"), "utf8"), /https:\/\/www\.skills\.google\/public_profiles\/74d9f309-957d-4671-ab6d-a40ec4ecb7fc/u, "Certificaciones debe enlazar al perfil público de Google Skills");

console.log(`Diez rutas estáticas, sitemap.xml y robots.txt verificados bajo ${distPath}`);
