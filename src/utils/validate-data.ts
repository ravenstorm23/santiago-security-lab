import type { z } from "astro/zod";

export function validateRecords<Schema extends z.ZodType>(
  sourceLabel: string,
  schema: Schema,
  records: readonly unknown[],
): z.output<Schema>[] {
  return records.map((record, index) => {
    const result = schema.safeParse(record);
    if (!result.success) {
      const details = result.error.issues
        .map((issue) => `${issue.path.join(".") || "<registro>"}: ${issue.message}`)
        .join("; ");
      throw new Error(`Validación fallida en ${sourceLabel}[${index}]: ${details}`);
    }
    return result.data;
  });
}
