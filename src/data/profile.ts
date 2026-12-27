import { profileSchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";
import { makeLinkedInSource, makeOwnerSource, makePublishedEditorialRecord } from "./editorial-record";

export const profileRecords = validateRecords("src/data/profile.ts", profileSchema, [{
  ...makePublishedEditorialRecord("profile-santiago-taborda", [
    makeOwnerSource("cv-2026-11-18", "CV FlowCV proporcionado por el propietario, 18 de noviembre de 2026", ["name", "summary", "contactEmail", "education", "experience", "certifications", "courses", "technologies"]),
    makeOwnerSource("owner-brief-2026-12-27", "Instrucciones de contenido y aprobación del propietario, 27 de diciembre de 2026", ["headline", "summary", "interests", "contactEmail", "linkedInUrl", "githubUrl", "googleSkillsUrl"]),
    makeLinkedInSource("linkedin-profile", ["headline", "linkedInUrl"]),
  ]),
  name: "Santiago Taborda Valencia",
  headline: "Cybersecurity Analyst | Antimalware & Runtime Protection | Cortex XSIAM | Cortex XDR",
  summary: "Soy analista de ciberseguridad y estudiante de Ingeniería de Sistemas, con experiencia en operaciones de seguridad administrada, antimalware, protección en tiempo de ejecución e investigación de incidentes. Trabajo con plataformas Cortex XSIAM y Cortex XDR, políticas de seguridad, consultas XQL, análisis de telemetría y capacidades de detección. También tengo experiencia con Prisma Cloud Runtime Protection y entornos cloud-native basados en Kubernetes. Me interesan la detección de amenazas, el análisis de malware, la protección de endpoints, la automatización y la mejora continua de las operaciones de seguridad.",
  interests: ["Antimalware", "Runtime Protection", "Security Operations", "Threat Detection and Investigation", "Cortex XSIAM", "Cortex XDR"],
  contactEmail: "addammyers@gmail.com",
  linkedInUrl: "https://www.linkedin.com/in/santiago-taborda-valencia/",
  githubUrl: "https://github.com/ravenstorm23",
  googleSkillsUrl: "https://skills.google/public_profiles/74d9f309-957d-4671-ab6d-a40ec4ecb7fc",
}]);
