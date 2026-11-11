# Arquitectura del contenido profesional

Estado: propuesta actualizada a partir de los requisitos de perfil recibidos el 10 de noviembre de 2026.

## Propósito

Representar el perfil profesional de Santiago Taborda Valencia con datos estructurados, revisables y separados de la presentación. Los datos suministrados por el propietario son la fuente de contenido para esta versión; no se completarán fechas, resultados, relaciones entre herramientas y tareas, niveles de dominio ni otros hechos por inferencia.

## Límites y responsabilidades

- **Presentación (`src/components`, `src/layouts`, `src/pages`):** renderiza registros validados; no contiene textos curriculares extensos ni datos de perfil duplicados.
- **Datos profesionales (`src/data`):** perfil, experiencia laboral, educación y taxonomías de tecnologías y habilidades, en módulos TypeScript tipados.
- **Contenido editorial (`src/content`):** blog y proyectos en colecciones Astro con esquemas. Proyectos personales solo se agregan cuando haya información verificable.
- **Research & Technical Notes (`src/content/research`):** notas técnicas con referencia a la publicación original, tipo de relación del propietario con el contenido y estado de revisión editorial.
- **Credenciales:** listas separadas para certificaciones, cursos y badges, con tipos explícitos, validación común y campos opcionales para evidencia.
- **Procedencia:** cada registro conserva referencia a su fuente, fecha de consulta y resultado de verificación. Los datos de LinkedIn funcionan como pistas, no sustituyen automáticamente datos más recientes del CV.
- **Validación:** esquemas en la frontera de contenido y generación estática. No se renderizan registros inválidos.
- **Activos públicos (`public`):** solo archivos cuya publicación haya sido aprobada. Los certificados privados y originales permanecen fuera del repositorio.

## Estructura objetivo

```text
src/
  components/
  layouts/
  pages/
  content.config.ts
  content/
    blog/
    projects/
    research/
  data/
    profile.ts
    experience.ts
    education.ts
    certifications.ts
    courses.ts
    badges.ts
    technologies.ts
    professional-skills.ts
    source-registry.ts
  schemas/
    professional-content.ts
  styles/
public/
  certificates/  # solo material aprobado para publicación
docs/
  architecture/
  adr/
```

La estructura es una guía de implementación; los archivos se crearán cuando se inicie el desarrollo de Astro.

## Flujo de contenido

```mermaid
flowchart LR
  Owner[CV actualizado y confirmaciones del propietario] --> Claims[Afirmaciones con procedencia]
  LinkedIn[LinkedIn público/indexado] --> Claims
  GitHub[GitHub y repositorios públicos] --> Claims
  Claims --> Review[Verificación y revisión del propietario]
  Review --> Files[Archivos TypeScript y Markdown aprobados]
  Files --> Schema[Tipos y esquemas de validación]
  Schema --> Astro[Generación estática con Astro]
  Astro --> Pages[Páginas accesibles del portafolio]
  Evidence[Enlaces verificables o archivos aprobados] --> Schema
```

Los registros de experiencia, educación, certificaciones, cursos y badges se mantienen en grupos distintos. Las tecnologías se relacionan con una experiencia solo mediante referencias expresamente confirmadas; su presencia en el stack general no implica que se usaran en cada responsabilidad.

Las referencias externas, publicaciones técnicas y proyectos encontrados en fuentes públicas pasan por revisión antes de mostrarse. Una publicación compartida no se clasifica automáticamente como artículo propio o proyecto. Los estados editoriales son `candidate`, `verified`, `approved` y `published`, en ese orden; cada transición requiere una validación explícita y un estado `candidate` nunca se publica automáticamente.

## Controles editoriales y privacidad

- Mantener el nombre del cargo tal como fue proporcionado y diferenciar empleo, prácticas, estudios, certificaciones oficiales, cursos, badges y proyectos personales.
- La Ingeniería de Sistemas permanece en estado «en curso», con noveno semestre; nunca se muestra como título finalizado.
- El objetivo a largo plazo de Security Architecture es una aspiración, no un cargo ni una experiencia actual.
- No mostrar niveles o porcentajes de dominio, identificadores privados de credenciales, información de clientes ni datos internos del empleador.
- Fechas, instituciones, enlaces verificables y evidencias son opcionales cuando no fueron suministrados. La interfaz no los inventa ni presenta marcadores pendientes como hechos.
- Cada archivo adjunto requiere revisión individual y aprobación antes de copiarse a un directorio público.

## Decisiones tecnológicas

- Astro genera páginas estáticas y mantiene el contenido principal disponible sin llamadas a servicios externos durante la visita.
- Los datos curriculares estructurados usan TypeScript y esquemas de validación; las publicaciones y proyectos editoriales usan colecciones de contenido Astro.
- Las certificaciones, cursos y badges pueden compartir campos base, pero sus colecciones y presentación permanecen separadas para que no se confundan sus categorías.
- Cada registro puede mantener referencias a varias fuentes, cada una con fecha de consulta y resultado de verificación; discrepancias de fecha o tipo se mantienen separadas hasta su resolución, sin fusionar registros automáticamente.
- Certificaciones oficiales, cursos e insignias son entidades diferentes, con esquemas y presentación propios.
- Research & Technical Notes guarda metadatos y enlaces a publicaciones originales, no copias completas de publicaciones externas.
- Las páginas CVE siguen siendo una colección de datos distinta del perfil profesional y conservan sus fuentes y fecha de actualización.

## Criterio de aceptación de esta actualización

El modelo implementado deberá poder actualizar los registros curriculares sin modificar componentes, rechazar datos requeridos ausentes o malformados y distinguir categorías sin atribuciones o niveles inventados. Ningún certificado se copia o publica en esta etapa.
