import rawDataset from "./cve-intelligence.json";
import { cveDatasetSchema } from "../schemas/cve";

export const cveDataset = cveDatasetSchema.parse(rawDataset);
export const cveRecords = cveDataset.records;

export function getCveRecord(id: string) {
  return cveRecords.find((record) => record.id === id);
}
