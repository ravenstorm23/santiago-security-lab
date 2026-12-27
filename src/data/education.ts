import { educationSchema } from "../schemas/professional";
import { validateRecords } from "../utils/validate-data";
import { makeOwnerSource, makePublishedEditorialRecord } from "./editorial-record";

export const education = validateRecords("src/data/education.ts", educationSchema, [
  {
    ...makePublishedEditorialRecord("education-iush-systems-engineering", [
      makeOwnerSource("cv-iush-education", "CV FlowCV proporcionado por el propietario, 18 de noviembre de 2026", ["institution", "program", "location", "startDate", "status"]),
      makeOwnerSource("owner-iush-education", "Información académica proporcionada por el propietario, 27 de diciembre de 2026", ["institution", "program", "startDate", "status", "currentSemester", "expectedCompletionYear"]),
    ]),
    institution: "Institución Universitaria Salazar y Herrera (IUSH)",
    program: "Ingeniería de Sistemas",
    location: "Medellín, Colombia",
    startDate: "2021-08",
    status: "in_progress",
    currentSemester: "Octavo semestre",
    expectedCompletionYear: "2027",
  },
  {
    ...makePublishedEditorialRecord("education-censa-computer-maintenance", [
      makeOwnerSource("cv-censa-education", "CV FlowCV proporcionado por el propietario, 18 de noviembre de 2026", ["institution", "program", "location", "startDate", "endDate", "status"]),
    ]),
    institution: "CENSA",
    program: "Ensamble y Mantenimiento de Equipos de Cómputo",
    location: "Medellín, Colombia",
    startDate: "2017-07",
    endDate: "2019-10",
    status: "completed",
  },
]);
