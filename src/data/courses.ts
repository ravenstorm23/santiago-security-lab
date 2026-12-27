import { courseSchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";
import { makeLinkedInSource, makeOwnerSource, makePublishedEditorialRecord } from "./editorial-record";

const owner = (id: string, fields: string[]) => makeOwnerSource(id, "CV FlowCV proporcionado por el propietario", fields);
const linkedin = (id: string, fields: string[]) => makeLinkedInSource(id, fields);
export const courses = validateRecords("src/data/courses.ts", courseSchema, [
  { ...makePublishedEditorialRecord("course-google-python", [owner("cv-google-python", ["name", "institution"])]), name: "Automatización de tareas de ciberseguridad con Python", institution: "Google / Coursera" },
  { ...makePublishedEditorialRecord("course-pan-cloud-security", [owner("cv-pan-cloud", ["name", "institution"])]), name: "Cloud Security Fundamentals", institution: "Palo Alto Networks" },
  { ...makePublishedEditorialRecord("course-pan-security-operations", [owner("cv-pan-soc", ["name", "institution"])]), name: "Security Operations Fundamentals", institution: "Palo Alto Networks" },
  { ...makePublishedEditorialRecord("course-pan-cortex-cloud", [owner("cv-pan-cortex-cloud", ["name", "institution"])]), name: "Fundamentos de Cortex Cloud", institution: "Palo Alto Networks" },
  { ...makePublishedEditorialRecord("course-cisco-networking", [owner("cv-cisco-networks", ["name", "institution"])]), name: "Dispositivos de red y configuración inicial", institution: "Cisco" },
  { ...makePublishedEditorialRecord("course-microsoft-computers", [owner("cv-ms-computers", ["name", "institution"])]), name: "Introducción a los ordenadores y a los sistemas operativos y de seguridad", institution: "Microsoft" },
  { ...makePublishedEditorialRecord("course-ibm-computers", [owner("cv-ibm-computers", ["name", "institution"])]), name: "Introducción a los ordenadores y a los sistemas operativos y de seguridad", institution: "IBM" },
  { ...makePublishedEditorialRecord("course-uci-problem-solving", [owner("cv-uci-problem-solving", ["name", "institution"])]), name: "Cómo resolver problemas y tomar decisiones con eficacia", institution: "University of California, Irvine" },
  { ...makePublishedEditorialRecord("course-threat-vectors", [linkedin("linkedin-threat-vectors", ["name", "institution", "completedAt"])]), name: "Vectores de amenazas a la ciberseguridad y mitigación", institution: "Coursera", completedAt: "2025-04" },
  { ...makePublishedEditorialRecord("course-cisco-intro-cyber", [linkedin("linkedin-cisco-intro", ["name", "institution", "completedAt"])]), name: "Introduction to Cybersecurity", institution: "Cisco", completedAt: "2025-02" },
  { ...makePublishedEditorialRecord("course-azure-basics-linkedin", [linkedin("linkedin-azure-basics-2025", ["name", "institution", "completedAt"])]), name: "Aspectos básicos de Microsoft Azure", institution: "Microsoft", completedAt: "2025-09", description: "Registro de formación observado en LinkedIn; se mantiene separado de Microsoft Certified: Azure Fundamentals (AZ-900), obtenido en 2026." },
  { ...makePublishedEditorialRecord("course-intro-networks-cloud", [linkedin("linkedin-networks-cloud", ["name", "institution"])]), name: "Introducción a las redes y a la computación en nube", institution: "Microsoft" },
  { ...makePublishedEditorialRecord("course-effective-copilot", [owner("cv-copilot-use-cases", ["name", "institution"])]), name: "Copilot: casos de uso y productividad", institution: "Microsoft" },
]);
