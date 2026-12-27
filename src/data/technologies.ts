import { technologySchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";
import { makeOwnerSource, makePublishedEditorialRecord } from "./editorial-record";

const source = (id: string) => makeOwnerSource(id, "CV FlowCV y perfil profesional proporcionados por el propietario", ["name", "category"]);
export const technologies = validateRecords("src/data/technologies.ts", technologySchema, [
  ...["Cortex XSIAM", "Cortex XDR", "Cortex Cloud", "Prisma Cloud Runtime Protection"].map((name, i) => ({ ...makePublishedEditorialRecord(`tech-palo-${i}`, [source(`cv-tech-palo-${i}`)]), name, category: "security_platforms" as const })),
  ...["XQL", "Security Operations", "Antimalware", "Runtime Protection", "Threat Detection", "Incident Investigation", "Security Policies", "Security Dashboards", "ITSM", "RFC"].map((name, i) => ({ ...makePublishedEditorialRecord(`tech-secops-${i}`, [source(`cv-tech-secops-${i}`)]), name, category: "security_operations" as const })),
  ...["Prisma Cloud", "Kubernetes", "Amazon EKS", "Azure AKS", "Cloud-native Security"].map((name, i) => ({ ...makePublishedEditorialRecord(`tech-cloud-${i}`, [source(`cv-tech-cloud-${i}`)]), name, category: "cloud_security" as const })),
  ...["Python", "GitHub", "React", "Node.js", "SQL"].map((name, i) => ({ ...makePublishedEditorialRecord(`tech-dev-${i}`, [source(`cv-tech-dev-${i}`)]), name, category: "programming_development" as const })),
  { ...makePublishedEditorialRecord("tech-dynatrace", [source("cv-tech-dynatrace")]), name: "Dynatrace", category: "security_operations" as const },
  { ...makePublishedEditorialRecord("tech-active-directory", [source("cv-tech-ad")]), name: "Active Directory", category: "identity_it" as const },
]);
