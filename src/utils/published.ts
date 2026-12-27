import type { z } from "astro/zod";

import { validateRecords } from "./validate-data";

/** Validate complete records before filtering them for public presentation. */
export function getPublishedRecords<Schema extends z.ZodType<{ editorialStatus: string }>>(
  sourceLabel: string,
  schema: Schema,
  records: readonly unknown[],
): z.output<Schema>[] {
  return validateRecords(sourceLabel, schema, records).filter((record) => record.editorialStatus === "published");
}
