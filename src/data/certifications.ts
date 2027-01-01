import { officialCertificationSchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";
import { makeOwnerSource, makePublishedEditorialRecord } from "./editorial-record";

export const certifications = validateRecords("src/data/certifications.ts", officialCertificationSchema, [
  { ...makePublishedEditorialRecord("cert-fortinet-fca", [makeOwnerSource("fortinet-fca-pdf", "Certificado Fortinet Certified Associate in Cybersecurity proporcionado por el propietario", ["name", "issuer", "issuedAt"])]), name: "Fortinet Certified Associate in Cybersecurity (FCA)", issuer: "Fortinet", issuedAt: "2026-02-22" },
  { ...makePublishedEditorialRecord("cert-fortinet-fcf", [makeOwnerSource("fortinet-fcf-pdf", "Certificado Fortinet Certified Fundamentals in Cybersecurity proporcionado por el propietario", ["name", "issuer", "issuedAt"])]), name: "Fortinet Certified Fundamentals in Cybersecurity (FCF)", issuer: "Fortinet", issuedAt: "2026-01-19" },
  { ...makePublishedEditorialRecord("cert-google-cloud-cybersecurity", [makeOwnerSource("cv-google-cybersecurity", "CV FlowCV proporcionado por el propietario", ["name", "issuer"])]), name: "Google Cloud Cybersecurity Certificate", issuer: "Google Cloud" },
  { ...makePublishedEditorialRecord("cert-az-900-2026", [makeOwnerSource("owner-az900-2026", "Credencial AZ-900 proporcionada por el propietario; obtenida el 26 de septiembre de 2026", ["name", "issuer", "issuedAt"])]), name: "Microsoft Certified: Azure Fundamentals (AZ-900)", issuer: "Microsoft", issuedAt: "2026-09-26" },
]);
