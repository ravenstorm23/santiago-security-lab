# Arquitectura del contenido profesional

Estado: base de portafolio, blog y dashboard estático CVE implementados en Fase 5; Fase 6 auditada y Fase 7 publicada desde la rama `develop` en GitHub Pages.

## Propósito

Representar un perfil profesional con datos estructurados, revisables y separados de la presentación. Los datos suministrados por el propietario son la fuente de contenido; no se completarán fechas, resultados, relaciones entre herramientas y tareas, niveles de dominio ni otros hechos por inferencia.

## Límites y responsabilidades

- **Presentación (`src/components`, `src/layouts`, `src/pages`):** renderiza registros validados; no contiene textos curriculares extensos ni datos de perfil duplicados.
- **Rutas estáticas:** `/`, `/about/`, `/experience/`, `/security-arsenal/`, `/certifications/`, `/projects/`, `/contact/`, `/blog/` y `/cve-intelligence/`. Los artículos `published` generan `/blog/[slug]/`; cada CVE validado genera `/cve-intelligence/[id]/`.
- **Datos profesionales (`src/data`):** perfil, experiencia laboral, educación y taxonomías de tecnologías y habilidades, validados durante el build con esquemas Zod importados desde `src/content.config.ts`.
- **Contenido editorial (`src/content`):** blog y proyectos en colecciones Astro con esquemas. Proyectos personales solo se agregan cuando haya información verificable.
- **Inteligencia CVE (`src/data/cve-intelligence.json`, `scripts/cve`):** el proceso de build valida el último conjunto de datos generado; la recopilación agrega NVD API 2.0, CISA KEV y FIRST EPSS. La automatización nunca crea artículos editoriales.
- **Research & Technical Notes (`src/content/research`):** notas técnicas con referencia a la publicación original, tipo de relación del propietario con el contenido y estado de revisión editorial.
- **Credenciales:** listas separadas para certificaciones, cursos y badges, con tipos explícitos, validación común y campos opcionales para evidencia.
- **Procedencia:** cada registro conserva referencia a su fuente, fecha de consulta y resultado de verificación. Los datos de LinkedIn funcionan como pistas, no sustituyen automáticamente datos más recientes del CV.
- **Validación:** esquemas en la frontera de contenido y generación estática. No se renderizan registros inválidos.
- **Activos públicos (`public`):** solo archivos cuya publicación haya sido aprobada. Los certificados privados y originales permanecen fuera del repositorio.

## Estructura objetivo

```text
astro.config.mjs
tsconfig.json
package.json
src/
  components/
    EmptyState.astro
    PageIntro.astro
    SiteHeader.astro
  layouts/
    BaseLayout.astro
  pages/
    about.astro
    blog/
      index.astro
      [slug].astro
    cve-intelligence/
      index.astro
      [id].astro
    certifications.astro
    contact.astro
    experience.astro
    index.astro
    projects.astro
    robots.txt.ts
    security-arsenal.astro
    sitemap.xml.ts
  content.config.ts
  content/
    blog/
    projects/
    research/
  data/
    cve-intelligence.json
    cve.ts
    profile.ts
    experience.ts
    education.ts
    certifications.ts
    courses.ts
    badges.ts
    technologies.ts
    professional-skills.ts
    validate.ts
  schemas/
    content.ts
  types/
    editorial.ts
    professional.ts
    content.ts
  utils/
    editorial.ts
  styles/
    global.css
scripts/
  cve/
    collector.mjs
  verify-static-output.mjs
.github/
  workflows/
    ci.yml
public/
  # activos aprobados; sin certificados en esta fundación
docs/
  architecture/
  adr/
```

El sitio estático contiene el portafolio profesional, proyectos publicados, rutas editoriales y el panel CVE. El perfil, experiencia, educación, certificaciones, cursos y tecnologías del propietario se guardan en módulos tipados; Signa se conserva como el único proyecto publicado con fuentes y secuencia editorial. Blog e investigación no tienen entradas publicadas. Los badges se consultan desde el perfil público de Google Skills. El dashboard CVE está separado del contenido editorial, incluye filtros locales y genera una página por CVE seleccionado: hasta 500 publicaciones NVD más las entradas KEV agregadas durante la ventana de 30 días. El total disponible y el límite se registran en el dataset. `sitemap.xml` contiene rutas estáticas y páginas generadas; `robots.txt` apunta al sitemap. `astro.config.mjs` configura `output: static`, `site: https://ravenstorm23.github.io` y `base: /santiago-taborda-valencia`.

## Flujo de contenido

```mermaid
flowchart LR
  Owner[CV actualizado y confirmaciones del propietario] --> Claims[Afirmaciones con procedencia]
  LinkedIn[LinkedIn público/indexado] --> Claims
  GitHub[GitHub y repositorios públicos] --> Claims
  Claims --> Review[Verificación y revisión del propietario]
  Review --> Files[Archivos TypeScript y Markdown aprobados]
  Files --> Schema[Tipos y esquemas de validación]
  Schema --> Filter[Filtro de registros published]
  Filter --> Astro[Generación estática con Astro]
  Astro --> Pages[Páginas accesibles del portafolio]
  Evidence[Enlaces verificables o archivos aprobados] --> Schema
```

Los registros de experiencia, educación, certificaciones, cursos y badges se mantienen en grupos distintos. Las tecnologías se relacionan con una experiencia solo mediante referencias expresamente confirmadas; su presencia en el inventario general no implica que se usaran en cada responsabilidad.

Las referencias externas, publicaciones técnicas y proyectos encontrados en fuentes públicas pasan por revisión antes de mostrarse. Una publicación compartida no se clasifica automáticamente como artículo propio o proyecto. Los estados editoriales son `candidate`, `verified`, `approved` y `published`, en ese orden; cada transición requiere una validación explícita y un estado `candidate` nunca se publica automáticamente.

## Controles editoriales y privacidad

- Mantener los nombres de cargos tal como fueron proporcionados y diferenciar empleo, prácticas, estudios, certificaciones oficiales, cursos, badges y proyectos personales.
- Distinguir estudios en curso de títulos finalizados.
- Representar objetivos profesionales como aspiraciones, no como cargos o experiencia actual.
- No mostrar niveles o porcentajes de dominio, identificadores privados de credenciales, información de clientes ni datos internos del empleador.
- Fechas, instituciones, enlaces verificables y evidencias son opcionales cuando no fueron suministrados. La interfaz no los inventa ni presenta marcadores pendientes como hechos.
- Cada archivo adjunto requiere revisión individual y aprobación antes de copiarse a un directorio público.

## Decisiones tecnológicas

- Astro genera páginas estáticas y mantiene el contenido principal disponible sin llamadas a servicios externos durante la visita.
- El recolector CVE consulta fuentes oficiales durante una ejecución programada o manual; el navegador solo consume el archivo JSON local validado durante build.
- Los datos curriculares estructurados usan TypeScript y esquemas Zod ejecutados durante el build; las publicaciones y proyectos editoriales usan colecciones de contenido Astro.
- Las certificaciones, cursos y badges tienen entidades y archivos de datos separados para que no se confundan sus categorías.
- Cada registro mantiene referencias a sus fuentes, fechas de consulta, resultado y evidencia de verificación; discrepancias se mantienen separadas hasta su resolución, sin fusionar registros automáticamente.
- Certificaciones oficiales, cursos e insignias son entidades diferentes, con esquemas y presentación propios.
- Research & Technical Notes guarda metadatos y enlaces a publicaciones originales, no copias completas de publicaciones externas.
- Las páginas CVE siguen siendo una colección de datos distinta del perfil profesional y conservan sus fuentes y fecha de actualización.
- Los registros candidatos quedan excluidos de las consultas públicas. Las consultas públicas usan filtros centralizados que solo devuelven registros validados en `published`; el historial debe demostrar secuencialmente verificación, aprobación y revisión de publicación.
- La secuencia editorial es una validación de integridad del repositorio y del build, no un mecanismo de autenticación para colaboradores con permisos sobre el código fuente.
- GitHub Actions valida, audita dependencias, construye y verifica las diez rutas principales, sitemap y robots. El workflow de actualización CVE tiene permiso `contents: write` solo en su job de actualización y activa un build de Pages validado cuando cambia el dataset; sus disparadores programados y manuales solo estarán activos cuando el archivo también exista en la rama por defecto. El workflow de Pages despliega el artefacto estático desde `develop` con `pages: write` e `id-token: write` únicamente en el job de despliegue.
- El índice pequeño del panel usa el color de acento `#78e0aa` sobre `#111a18`; su contraste WCAG calculado es superior a 4.5:1. Es un texto estático no interactivo, por lo que no define estados hover o focus propios.

## Criterio de aceptación de esta actualización

El modelo implementado deberá poder actualizar los registros curriculares sin modificar componentes, rechazar datos requeridos ausentes o malformados y distinguir categorías sin atribuciones o niveles inventados. Ningún certificado se copia o publica en esta etapa.
