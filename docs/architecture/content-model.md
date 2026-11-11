# Modelo de contenido profesional

Este documento define los registros necesarios para el perfil entregado por el propietario. No es una afirmación de que los archivos TypeScript, esquemas o páginas ya estén implementados.

## Entidades

| Entidad | Campos principales | Reglas |
|---|---|---|
| Perfil | nombre, titular profesional, resumen, intereses, objetivo profesional | El objetivo de Security Architecture se marca como aspiración futura. |
| Experiencia laboral | empleador, cargo original, ubicación, inicio, fin/actualidad, responsabilidades, tecnologías relacionadas | No cambiar el título del cargo ni asignar herramientas a una responsabilidad sin evidencia. |
| Educación | institución, programa, ubicación, inicio, fin opcional, estado, semestre opcional | Ingeniería de Sistemas: en curso, noveno semestre. |
| Certificación oficial | nombre, entidad emisora, fecha opcional, descripción opcional, URL verificable opcional, archivo aprobado opcional | Entidad propia; no exponer IDs internos. |
| Curso | nombre, institución, fecha opcional, descripción y evidencia opcionales | Entidad propia; no presentarlo como certificación profesional. |
| Insignia | nombre, emisor, fecha opcional, URL o evidencia opcional | Entidad propia; Google Cloud Skill Badges se muestran aparte de certificaciones profesionales. |
| Tecnología | nombre y categoría | Sin niveles de competencia ni porcentajes. |
| Habilidad profesional | nombre y categoría | Separada de productos y herramientas. |
| Proyecto | título, resumen, objetivo, arquitectura, tecnologías, implementación, resultados, aprendizajes, repositorio/evidencia | Colección Astro; no crear ejemplos ficticios para aparentar proyectos realizados. |
| Artículo | título, fechas, categoría, resumen, cuerpo, referencias y etiquetas | Colección Astro en Markdown/MDX y validación de metadatos. |
| Nota técnica | título, tema, resumen propio, relación del propietario con la publicación, URL original y referencias | Colección Astro independiente; nunca copiar un artículo completo ni atribuir como propia una publicación compartida. |
| Referencia de procedencia | `sourceType`, `sourceLabel`, `sourceUrl` opcional, `consultedAt`, `verificationStatus`, campos respaldados | Obligatoria para cada registro, incluidas entidades profesionales y editoriales. |
| Metadatos editoriales | `editorialStatus` | Obligatorios para cada registro; valores limitados al flujo controlado de esta sección. |

## Categorías de tecnologías

- **Security Platforms:** Prisma Cloud, Cortex XSIAM, Cortex XDR, Cortex Cloud.
- **Network Security:** Fortinet, firewalls, políticas de seguridad y control de tráfico.
- **Security Operations:** monitoreo, análisis de alertas, logs, gestión de incidentes y consultas XQL.
- **Cloud Security:** AWS, Google Cloud, Azure, Runtime Protection y fundamentos de Kubernetes.
- **Programming and Development:** Python, JavaScript, React, Node.js, SQL, Git y GitHub.
- **Identity and IT:** Active Directory, Microsoft 365, redes y herramientas ITSM.
- **Automation and AI:** IA generativa aplicada al código, automatización, productividad y Prompt Engineering aplicado al desarrollo y tareas técnicas.

Las habilidades profesionales incluyen diagnóstico y resolución de problemas técnicos, análisis, pensamiento lógico, atención al detalle, documentación y comunicación, y gestión/priorización de incidentes y requerimientos.

## Registros curriculares de la fuente recibida

Todos los registros profesionales y editoriales descritos en este documento están en estado `candidate` para el sitio. El documento es una especificación y revisión interna del modelo; no publica esos registros en una página web. Ninguna entrada se considera aprobada o publicada por aparecer aquí.

Cada registro conserva `provenance[]`; cada referencia incluye `sourceType`, `sourceLabel`, `sourceUrl` cuando exista, `consultedAt` (fecha ISO 8601), `verificationStatus` y los campos que respalda. Los registros tienen un solo `editorialStatus`, limitado a `candidate`, `verified`, `approved` o `published`. La transición es secuencial y explícita: `candidate` → `verified` → `approved` → `published`. No se permite saltar estados ni publicar automáticamente; una fuente pública o una validación técnica no equivale a aprobación del propietario. Los registros pendientes de resolución permanecen en `candidate`.

`verificationStatus` es distinto del estado editorial y usa valores controlados `not_checked`, `source_accessible`, `claim_verified`, `conflict` y `unavailable`. Precedencia editorial: usar el CV actualizado para información profesional actual; usar enlaces oficiales de verificación para detalles de credenciales; usar LinkedIn como fuente de pistas y contexto público; usar GitHub para comprobar existencia y contenido de repositorios. Si dos fuentes discrepan, conservar ambas referencias y afirmaciones, mantener `editorialStatus: candidate` y no sobrescribir silenciosamente.

### Referencias fuente consultadas

`consultedAt` registra cuándo se revisó la fuente para este modelo; no es una fecha de emisión de certificado ni una fecha de publicación.

| ID de referencia | Fuente | URL | `consultedAt` | `verificationStatus` observado |
|---|---|---|---|---|
| `SRC-OWNER-PROFILE-2026-11-10` | Actualización de requisitos profesionales proporcionada por el propietario | Referencia interna a la actualización recibida | 2026-11-10 | `source_accessible` |
| `SRC-LINKEDIN-PROFILE-2026-11-10` | Perfil público de LinkedIn; vista indexada | https://co.linkedin.com/in/santiago-taborda-valencia | 2026-11-10 | `source_accessible`; la página directa no cargó, se consultó el extracto indexado |
| `SRC-LINKEDIN-5W-CSIRT-2026-11-10` | Publicación indexada sobre 5W y CSIRT | https://es.linkedin.com/posts/santiago-taborda-valencia_incidentmanagement-socanalyst-cyberresilience-activity-7443339211832864768-RlYe | 2026-11-10 | `source_accessible` |
| `SRC-LINKEDIN-CLOUD-2026-11-10` | Publicación indexada sobre Cloud Security | https://es.linkedin.com/posts/santiago-taborda-valencia_cloudsecurity-cybersecurity-googlecloud-mitre-owasp-activity-7448812778938621953-UaJa | 2026-11-10 | `source_accessible` |
| `SRC-GITHUB-SIGNA-2026-11-10` | Repositorio público enlazado desde el perfil | https://github.com/ravenstorm23/Traductor_de_se-as | 2026-11-10 | `claim_verified` para existencia del repositorio; no verifica autoría individual o resultados |
| `SRC-MICROSOFT-AZ900-VERIFY` | Enlace de verificación de Microsoft Learn suministrado por el propietario | https://learn.microsoft.com/es-mx/users/santiagotabordavalencia-6956/credentials/certification/azure-fundamentals?tab=credentials-tab | 2026-11-10 | `unavailable`; se intentó consultar y la fuente no pudo cargarse en esta revisión |

Cada registro curricular y editorial referencia los ID(s) fuente pertinentes en `provenance[]`. AZ-900 enlaza a `SRC-OWNER-PROFILE-2026-11-10` y `SRC-MICROSOFT-AZ900-VERIFY`; la credencial Azure de septiembre de 2025 enlaza a `SRC-LINKEDIN-PROFILE-2026-11-10`. Los candidatos CuidApp y Signa enlazan a LinkedIn; Signa añade su repositorio GitHub. Las dos notas técnicas enlazan a su post original correspondiente. Los candidatos no heredan una verificación de otro registro.

### Experiencia

1. **NETDATA COLOMBIA SAS** — **Junior Managed Security Services Engineering** — Antioquia, Colombia — desde abril de 2026, actual. Responsabilidades: gestión y seguimiento de incidentes y requerimientos ITSM; triage, priorización y escalamiento según criticidad y SLA; monitoreo y aseguramiento de plataformas administradas; soporte técnico remoto; análisis de incidentes y cambios; documentación de RFC; escalamiento a equipos y fabricantes; actualización de documentación y bases de conocimiento; seguimiento de SLA, KPI y calidad; apoyo a Customer Support y mejora continua; comunicación y seguimiento con clientes; cumplimiento de políticas de seguridad y RBAC.
2. **Softgic** — **Auxiliar de Sistemas (Prácticas)** — Antioquia, Colombia — abril a octubre de 2019. Responsabilidades: soporte de primer nivel; seguimiento de requerimientos e incidentes; usuarios y permisos con Active Directory; mantenimiento de hardware/software; diagnóstico; documentación y trazabilidad; orientación a usuarios; inventario e infraestructura; solución básica de redes y sistemas; buenas prácticas de seguridad para usuarios, accesos y recursos.

Tecnologías relacionadas con el puesto actual en el nivel general del registro: Prisma Cloud, Cortex XSIAM, Cortex XDR, Cortex Cloud, Fortinet, consultas XQL, monitoreo, análisis de alertas, logs, gestión de incidentes, Cloud Security y fundamentos de Kubernetes. No se infiere qué herramienta se usó en cada responsabilidad.

### Educación

- **Ingeniería de Sistemas** — Institución Universitaria Salazar y Herrera (IUSH) — Medellín, Colombia — agosto de 2021 a actualidad — en curso, noveno semestre.
- **Ensamble y Mantenimiento de Equipos de Cómputo** — CENSA — julio de 2017 a octubre de 2019.

### Certificaciones oficiales reportadas

- Fortinet Certified Associate (FCA) — Fortinet.
- Fortinet Certified Fundamentals (FCF) — Fortinet.
- Google Cloud Cybersecurity Certificate — Google.
- Microsoft Certified: Azure Fundamentals (AZ-900) — Microsoft — obtenida el 26 de septiembre de 2026. Verificación: [Microsoft Learn](https://learn.microsoft.com/es-mx/users/santiagotabordavalencia-6956/credentials/certification/azure-fundamentals?tab=credentials-tab).

La evidencia local del certificado AZ-900 no está disponible entre los archivos adjuntos inspeccionados; el dato se conserva como registro candidato a verificación a partir de la información y URL proporcionadas. No se publica un ID interno ni el archivo del certificado.

### Cursos y formación complementaria

- Automatiza las tareas de ciberseguridad con Python — Google / Coursera.
- Cloud Security, SOC Fundamentals & Cortex Cloud — Palo Alto Networks.
- Networking Devices and Initial Configuration — Cisco.
- Introduction to Computers, Operating Systems and Security — Microsoft / IBM.
- Cybersecurity Threat Vectors and Mitigation — Microsoft.
- Resolución de problemas y toma de decisiones eficaz — UC Irvine.
- Amazon EKS Knowledge Badge Assessment — AWS.
- Basic Observability for Amazon EKS — AWS.
- Cortex Cloud — Palo Alto Networks.
- Deploying Microservices to Amazon EKS — AWS.
- Introduction to Container Basics — AWS.
- The Amazon EKS Cluster — AWS.

### Google Cloud Skill Badges

- Conecta redes en la nube con NCC.
- Network Security Engineer.
- Administra el acceso con privilegios usando IAM.
- Crea una infraestructura con Terraform en Google Cloud.
- Crea aplicaciones sin servidores con Cloud Run Functions.
- Implementar soluciones de voz e idioma con APIs preentrenadas.
- Gestión de identidades y API de IA preentrenadas.
- Configura cuentas de servicio y roles de IAM para Google Cloud.
- Implementa Cloud Load Balancing para Compute Engine.
- Build Global and Regional Load Balancing Solutions.

### Certificaciones observadas en LinkedIn — candidatas pendientes de cruce

La fuente es el perfil público/indexado. Las fechas siguientes son meses/años tal como aparecen en el resultado indexado; no sustituyen el CV ni evidencia verificable.

| Certificación observada | Emisor | Fecha en LinkedIn | Estado editorial / tratamiento |
|---|---|---|---|
| Cloud Security Fundamentals | Palo Alto Networks | octubre de 2025 | `candidate`; cruzar con certificado local y CV. |
| Security Operations Fundamentals | Palo Alto Networks | octubre de 2025 | `candidate`; cruzar con certificado local y CV. |
| Aspectos básicos de Microsoft Azure | Microsoft | septiembre de 2025 | `candidate`; mantener separada de AZ-900 (26-09-2026) hasta confirmar si es curso/credencial distinta o actualización. |
| Introducción a las redes y a la computación en nube | Microsoft | junio de 2025 | `candidate`; cruzar con inventario local. |
| Introducción a los ordenadores y a los sistemas operativos y de seguridad | Microsoft | mayo de 2025 | `candidate`; posible coincidencia con curso Microsoft / IBM; no fusionar todavía. |
| Cómo resolver problemas y tomar decisiones con eficacia | University of California, Irvine | abril de 2025 | `candidate`; posible coincidencia con curso UC Irvine suministrado. |
| Vectores de amenazas a la ciberseguridad y mitigación | Coursera | abril de 2025 | `candidate`; mantener separado del curso similar atribuido a Microsoft. |
| Introduction to Cybersecurity | Cisco | febrero de 2025 | `candidate`; cruzar con inventario local y CV. |

No se copian identificadores de credenciales que aparezcan en LinkedIn. El inventario de certificados del equipo y el CV actualizado todavía deben revisarse para resolver coincidencias y fechas.

### Research & Technical Notes — candidatos públicos pendientes

La colección permite enlazar a la fuente original y etiquetar cada nota por tema (incident analysis, incident response/CSIRT, cloud security, vulnerability management, MITRE ATT&CK, CSPM y Policy as Code). Solo se mostrará el título, resumen propio, temas y enlace aprobados; no se almacena una copia íntegra del post. `authorRelation` distingue `original`, `shared`, `commentary` y `unknown`.

- **Anatomía de un incidente / metodología 5W y roles CSIRT:** LinkedIn lo atribuye a una publicación de Santiago; `editorialStatus: candidate`, pendiente de revisión del propietario. Enlace al [post original](https://es.linkedin.com/posts/santiago-taborda-valencia_incidentmanagement-socanalyst-cyberresilience-activity-7443339211832864768-RlYe).
- **Cloud Security, vulnerabilidades, MITRE ATT&CK, CSPM y Policy as Code:** publicación técnica indexada en LinkedIn; `editorialStatus: candidate`, sin copiar texto completo. Enlace al [post original](https://es.linkedin.com/posts/santiago-taborda-valencia_cloudsecurity-cybersecurity-googlecloud-mitre-owasp-activity-7448812778938621953-UaJa).

### Proyectos públicos — candidatos sujetos a revisión

El perfil indexado muestra **CuidApp** y **Signa** en la sección Proyectos. Ambos mantienen `editorialStatus: candidate`; no se publican fichas ni resultados hasta confirmar participación, alcance y contenido con el propietario. Para **Signa**, el perfil enlaza a un repositorio público de GitHub ([Traductor_de_se-as](https://github.com/ravenstorm23/Traductor_de_se-as)); la existencia del repositorio es verificable, pero la ficha del portafolio aún requiere revisión del propietario. CuidApp queda como candidato con referencia LinkedIn solamente.

## Esquema lógico propuesto

```mermaid
classDiagram
  class Profile {
    name
    headline
    summary
    interests[]
    careerGoal
  }
  class WorkExperience {
    employer
    title
    location
    startDate
    endDate?
    responsibilities[]
    technologyRefs[]
  }
  class Education {
    institution
    program
    status
    startDate
    endDate?
    currentSemester?
  }
  class OfficialCertification {
    name
    issuer
    issuedAt?
    verificationUrl?
    approvedAsset?
    provenance[]
    editorialStatus
  }
  class Course {
    name
    institution
    completionDate?
    provenance[]
    editorialStatus
  }
  class SkillBadge {
    name
    issuer
    issuedAt?
    verificationUrl?
    provenance[]
    editorialStatus
  }
  class Technology {
    name
    category
  }
  class ProfessionalSkill {
    name
    category
  }
  class TechnicalNote {
    title
    topic[]
    authorRelation
    originalUrl
    references[]
    editorialStatus
  }
  class Project {
    title
    repositoryUrl?
    provenance[]
    editorialStatus
  }
  class ExternalReference {
    kind
    url
    consultedAt
    verificationStatus
  }
  class EditorialRecord {
    provenance[]
    editorialStatus
  }
  Profile --|> EditorialRecord
  WorkExperience --|> EditorialRecord
  Education --|> EditorialRecord
  Technology --|> EditorialRecord
  ProfessionalSkill --|> EditorialRecord
  OfficialCertification --|> EditorialRecord
  Course --|> EditorialRecord
  SkillBadge --|> EditorialRecord
  TechnicalNote --|> EditorialRecord
  Project --|> EditorialRecord
  Profile "1" --> "many" WorkExperience
  Profile "1" --> "many" Education
  Profile "1" --> "many" OfficialCertification
  Profile "1" --> "many" Course
  Profile "1" --> "many" SkillBadge
  WorkExperience "many" --> "many" Technology
  TechnicalNote "many" --> "many" ExternalReference
  Project "many" --> "many" ExternalReference
```

Certificación oficial, curso e insignia son entidades y colecciones distintas; no se usan valores de un campo `kind` común para convertir una categoría en otra. La relación experiencia-tecnología solo contiene asociaciones confirmadas y no se completa automáticamente desde el inventario general.

## Validación prevista

- Campos identificadores, nombre y emisor/institución requeridos según la entidad; fechas opcionales cuando no fueron recibidas.
- Fechas normalizadas como `YYYY-MM` o fecha completa cuando la fuente la proporciona; se evita inventar el día de inicio/fin.
- `status` de educación con valores controlados, incluido `in_progress`.
- URL de verificación válida si se proporciona; activo local debe apuntar a un archivo público aprobado.
- Categorías y tipos restringidos a enumeraciones; arreglos de responsabilidades y referencias tipados.
- No hay campos públicos de porcentaje, nivel de competencia, ID interno de credencial o datos de cliente.
- Cada registro incluye al menos una referencia de procedencia con fuente, fecha ISO 8601 de consulta y resultado de verificación. `editorialStatus` admite únicamente `candidate`, `verified`, `approved` y `published`; las transiciones son explícitas y secuenciales. Un `candidate` no puede publicarse automáticamente ni saltarse `verified` y `approved`.
- Las coincidencias probables se marcan como candidatos de duplicado, no se consolidan hasta verificar emisor, nombre, fecha y evidencia.
- Los enlaces externos deben validarse como URLs, permanecer asociados con el registro que respaldan y distinguir perfil, post original, emisor oficial y repositorio.
