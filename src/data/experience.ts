import { workExperienceSchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";
import { makeOwnerSource, makePublishedEditorialRecord } from "./editorial-record";

export const workExperience = validateRecords("src/data/experience.ts", workExperienceSchema, [
  {
    ...makePublishedEditorialRecord("experience-netdata-antimalware", [
      makeOwnerSource("cv-netdata-2026", "CV FlowCV proporcionado por el propietario, 18 de noviembre de 2026", ["employer", "title", "location", "startDate", "responsibilities"]),
      makeOwnerSource("owner-netdata-brief", "Instrucciones de experiencia y responsabilidades del propietario, 27 de diciembre de 2026", ["employer", "title", "location", "startDate", "responsibilities", "technologyRefs"]),
    ]),
    employer: "Netdata Cybersecurity",
    title: "Analista Junior de Ciberseguridad | Antimalware",
    location: "Medellín, Colombia",
    startDate: "2026-04",
    responsibilities: [
      "Administración y operación de las plataformas Palo Alto Networks Cortex XSIAM y Cortex XDR para protección, detección y monitoreo de amenazas.",
      "Creación, configuración y modificación de políticas de seguridad.",
      "Investigación, análisis y validación de alertas e incidentes de seguridad.",
      "Desarrollo de consultas XQL para búsqueda, correlación e investigación de eventos y threat hunting.",
      "Creación y adaptación de dashboards de monitoreo y análisis de telemetría de seguridad.",
      "Triage, priorización y escalamiento de hallazgos según los SLA establecidos.",
      "Gestión de requerimientos, incidentes y cambios mediante ITSM, con documentación técnica y administración de RFC.",
      "Monitoreo de Runtime Protection con Prisma Cloud en entornos cloud-native basados en Kubernetes, Amazon EKS y Azure AKS.",
      "Documentación de procedimientos técnicos y actividades operativas.",
    ],
    technologyRefs: ["Cortex XSIAM", "Cortex XDR", "XQL", "Prisma Cloud Runtime Protection", "Kubernetes", "Amazon EKS", "Azure AKS", "ITSM"],
  },
  {
    ...makePublishedEditorialRecord("experience-softgic-systems-assistant", [
      makeOwnerSource("cv-softgic-2019", "CV FlowCV proporcionado por el propietario, 18 de noviembre de 2026", ["employer", "title", "location", "startDate", "endDate", "responsibilities"]),
      makeOwnerSource("owner-softgic-brief", "Instrucciones de experiencia del propietario, 27 de diciembre de 2026", ["employer", "title", "location", "startDate", "endDate", "responsibilities"]),
    ]),
    employer: "Softgic",
    title: "Auxiliar de Sistemas (Prácticas)",
    location: "Sabaneta, Antioquia, Colombia",
    startDate: "2019-04",
    endDate: "2019-10",
    responsibilities: [
      "Soporte técnico de primer nivel y mantenimiento preventivo y correctivo de hardware.",
      "Administración de Active Directory y gestión de identidades de usuario.",
      "Diagnóstico de fallas técnicas y optimización del rendimiento de equipos.",
    ],
    technologyRefs: ["Active Directory", "Operating Systems"],
  },
]);
