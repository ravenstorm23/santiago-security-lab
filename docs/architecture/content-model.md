# Modelo de contenido

Este documento describe la estructura técnica del contenido del portafolio. No contiene registros personales, inventarios profesionales ni ejemplos que representen al titular.

## Entidades

| Entidad | Campos principales | Reglas |
|---|---|---|
| Perfil | nombre, titular profesional, resumen, intereses, objetivo profesional, enlaces de contacto | El objetivo profesional se distingue de experiencia y cargos actuales. |
| Experiencia laboral | empleador, cargo original, ubicación, fechas, responsabilidades, referencias a tecnologías | No se infieren fechas ni se relacionan herramientas con responsabilidades sin evidencia. |
| Educación | institución, programa, ubicación, fechas, estado, semestre opcional | `status` usa `in_progress` o `completed`. |
| Certificación oficial | nombre, emisor, fecha opcional, URL verificable opcional, activo aprobado opcional | Entidad independiente; no expone identificadores internos. |
| Curso | nombre, institución, fecha opcional, descripción y evidencia opcionales | No se representa como certificación profesional. |
| Insignia | nombre, emisor, fecha opcional, URL o evidencia opcional | Entidad independiente de certificaciones y cursos. |
| Tecnología | nombre y categoría controlada | Sin niveles o porcentajes de dominio. |
| Habilidad profesional | nombre y categoría controlada | Separada de productos y herramientas. |
| Proyecto | título, descripción, objetivos, tecnologías, arquitectura, contribuciones, enlaces, imágenes y fechas | Colección Astro validada; comienza vacía. |
| Afirmación | `claimId`, enunciado | Identifica una afirmación factual del contenido; cada afirmación de un registro publicado requiere respaldo verificado. |
| Artículo | título, fechas, categoría, resumen, `claims[]`, cuerpo, referencias y etiquetas | Colección Astro en Markdown; sus referencias se clasifican y validan contra afirmaciones y procedencia. |
| Nota técnica | título, temas, resumen, relación con publicación, `claims[]`, URL original y referencias | Colección independiente; no copia artículos completos ni presume autoría. |
| Referencia de contenido | `referenceId`, tipo, título, URL; vínculo a `sourceId` y `claimIds[]` cuando respalda afirmaciones | Es `informational` o `claim_support`; los campos de respaldo no se admiten en referencias informativas. |
| Referencia de procedencia | `sourceId` opcional, tipo, etiqueta, URL, fecha consultada, verificación y campos respaldados | Un vínculo `claim_support` requiere `sourceId` único, URL coincidente y estado `claim_verified`. |
| Evento editorial | identificador, origen, destino, fecha, responsable y evidencia | Historial ordenado y completo; define el estado actual del registro. |

## Relaciones y separación

- Perfil agrupa experiencia, educación, certificaciones, cursos e insignias.
- Una experiencia puede relacionarse con tecnologías solo cuando existe una referencia confirmada.
- Las afirmaciones se enumeran en `claims[]` mediante `claimId` y enunciado. La revisión del propietario debe asegurar que todas las afirmaciones factuales del cuerpo Markdown estén representadas allí.
- Cada `references[]` tiene un `referenceId` y un `kind`: `informational` para bibliografía, contexto o lecturas adicionales, o `claim_support` para evidencia de afirmaciones.
- Una referencia `claim_support` requiere `sourceId` y uno o más `claimIds[]`. Cada ID debe existir; la fuente debe existir en `provenance[]`, tener estado `claim_verified` y su `sourceUrl` debe coincidir con la URL citada. Cada afirmación de un registro publicado debe tener al menos un vínculo `claim_support` válido.
- Una referencia `informational` no puede incluir `sourceId` ni `claimIds[]`. Una misma URL no puede aparecer a la vez con uso informativo y como respaldo de afirmaciones.
- `research.originalUrl` es un objeto con URL y relación explícita. `relation: origin_only` identifica el origen documental y no es evidencia. `relation: claim_support` exige el mismo vínculo a `sourceId` y `claimIds[]` que cualquier otro respaldo.
- Certificaciones oficiales, cursos e insignias tienen tipos y módulos de datos distintos.
- La colección CVE permanece separada del perfil profesional y se valida con un esquema propio antes de generar sus páginas.

## Procedencia y verificación

Cada registro mantiene `provenance[]`. Las fuentes pueden tener un `sourceId` estable, además de `sourceType`, `sourceLabel`, `sourceUrl`, `consultedAt`, `verificationStatus`, `fieldsSupported` y, para afirmaciones verificadas, una referencia a la evidencia de verificación. Los `claimIds[]` de las referencias `claim_support` deben corresponder a entradas de `claims[]`; no se enlazan por coincidencia de títulos. Las referencias de evidencia deben ser URLs HTTPS o identificadores con prefijo `review:` o `evidence:`. `consultedAt` indica cuándo se consultó la fuente; no representa una fecha de emisión o publicación.

Los estados de verificación son `not_checked`, `source_accessible`, `claim_verified`, `conflict` y `unavailable`. Una etiqueta o referencia sintácticamente válida no comprueba por sí sola que la evidencia exista ni que respalde la afirmación. No hay un registro central de evidencias en esta arquitectura; la revisión externa debe comprobar cada referencia antes de aprobar contenido. Si el equipo necesita validación automática de existencia, una ampliación compatible sería un índice versionado de revisiones con ID, slug del registro, fecha y campos revisados; los archivos privados de evidencia permanecerían fuera del repositorio y el build comprobaría que cada ID referido aparezca en el índice.

## Flujo editorial

Los estados permitidos son `candidate`, `verified`, `approved` y `published`. Un registro candidato válido no tiene eventos de transición. Cada avance agrega un evento al historial:

```text
candidate → verified → approved → published
```

- `candidate → verified` requiere procedencia consultada y evidencia de verificación.
- `verified → approved` requiere aprobación con identificador, fecha, responsable y referencia a la revisión.
- `approved → published` exige que la aprobación anterior siga presente, todas las fuentes de procedencia estén `claim_verified`, cada referencia `claim_support` apunte a su fuente y afirmaciones existentes, y cada afirmación registrada tenga respaldo.
- Las referencias `informational` y un `originalUrl` con `relation: origin_only` no satisfacen los requisitos de evidencia de afirmaciones.
- No se permiten saltos, retrocesos ni un estado actual que no coincida con el último evento.
- La validación del registro completo y la autorización de una transición son operaciones separadas.
- Las consultas públicas filtran por `published` y los registros se validan durante el build.

Este historial es un control de integridad editorial del repositorio y del proceso de build. No autentica a quien edita el código ni protege contra alguien con permisos para modificar fuente, historial o workflow.

## Validación

Los esquemas Zod estrictos validan el contenido Markdown y todos los módulos de datos profesionales durante la construcción. Los campos desconocidos se rechazan para evitar errores de nombre o datos fuera del modelo. Los errores indican el módulo o índice del registro y la ruta del campo inválido. Los filtros centralizados solo devuelven datos validados cuyo estado actual es `published`; los módulos de datos permanecen vacíos hasta incorporar registros aprobados.

La validación estructural comprueba IDs, relaciones, URLs y estados declarados; no demuestra que una fuente sea auténtica, actual o veraz, ni que una referencia marcada `informational` no se esté usando semánticamente como evidencia. La revisión humana debe confirmar la clasificación de cada referencia y que `claims[]` cubra las afirmaciones factuales del cuerpo Markdown.

Las fechas de procedencia y eventos editoriales son cadenas ISO 8601 UTC con milisegundos. Las fechas de calendario del contenido son cadenas `YYYY-MM-DD`; Zod las valida antes de convertirlas a `Date`. No se coaccionan `null`, números, cadenas vacías ni valores inválidos a fechas.

Las URLs externas deben ser HTTPS. Las fechas se validan sin inventar precisión que la fuente no proporciona. No se admiten campos públicos de nivel de dominio, identificadores privados de credenciales ni información de clientes.

Las pruebas automatizadas de validación editorial y datos se ejecutan con `npm test`.

## Presentación pública actual

La interfaz estática expone `/`, `/about/`, `/experience/`, `/security-arsenal/`, `/certifications/`, `/projects/`, `/contact/`, `/blog/`, `/research/` y `/cve-intelligence/`. Cada ruta profesional y editorial filtra por `editorialStatus: published`; las rutas CVE usan su propio conjunto validado, separado del historial editorial. Signa es el único proyecto público y conserva fecha de precisión mensual y su fuente enlazada. Los artículos publicados generan páginas individuales y tarjetas; la búsqueda local consulta título, resumen y etiquetas. La ruta Investigación enumera notas publicadas con atribución y fuentes; si no las hay, explica que no se atribuye como propio el contenido compartido. El dashboard CVE incluye hasta 500 publicaciones NVD de los últimos 30 días, más entradas KEV añadidas durante la misma ventana, con filtros por severidad, fabricante/producto, fecha de publicación, estado KEV y fecha de alta KEV. El dataset registra la cantidad consultada y el límite de inclusión. El sitemap incluye únicamente rutas estáticas y entradas publicadas o CVE validados. El recolector nunca produce artículos editoriales. Los registros candidatos no se incluyen en la salida pública. Certificaciones oficiales y cursos se presentan por separado; los badges remiten al perfil público de Google Skills.
