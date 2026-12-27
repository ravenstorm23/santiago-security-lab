import { officialCertificationSchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";
import { makeOwnerSource, makePublishedEditorialRecord } from "./editorial-record";

export const certifications = validateRecords("src/data/certifications.ts", officialCertificationSchema, [
  { ...makePublishedEditorialRecord("cert-fca", [makeOwnerSource("cv-fca", "CV FlowCV proporcionado por el propietario", ["name", "issuer"])]), name: "FCA — Cortex XDR: Prevention and Deployment", issuer: "Palo Alto Networks" },
  { ...makePublishedEditorialRecord("cert-fcf", [makeOwnerSource("cv-fcf", "CV FlowCV proporcionado por el propietario", ["name", "issuer"])]), name: "FCF — Cortex XDR: Investigation and Analysis", issuer: "Palo Alto Networks" },
  { ...makePublishedEditorialRecord("cert-google-cloud-cybersecurity", [makeOwnerSource("cv-google-cybersecurity", "CV FlowCV proporcionado por el propietario", ["name", "issuer"])]), name: "Google Cloud Cybersecurity Certificate", issuer: "Google Cloud" },
  { ...makePublishedEditorialRecord("cert-az-900-2026", [makeOwnerSource("owner-az900-2026", "Credencial AZ-900 proporcionada por el propietario; obtenida el 26 de septiembre de 2026", ["name", "issuer", "issuedAt"])]), name: "Microsoft Certified: Azure Fundamentals (AZ-900)", issuer: "Microsoft", issuedAt: "2026-09-26" },
]);
