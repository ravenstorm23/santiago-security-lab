import { editorialFieldsSchema, type EditorialSnapshot, type EditorialTransition } from "../schemas/editorial";

/** Validate editorial metadata and authorize exactly one sequential transition. */
export function transitionEditorialRecord<T extends EditorialSnapshot>(
  currentRecord: T,
  event: EditorialTransition,
): T {
  const current = editorialFieldsSchema.parse({
    editorialStatus: currentRecord.editorialStatus,
    provenance: currentRecord.provenance,
    editorialHistory: currentRecord.editorialHistory,
  });

  if (event.from !== current.editorialStatus) {
    throw new Error(
      `Transición rechazada: el registro está en ${current.editorialStatus}, pero el evento declara ${event.from}.`,
    );
  }

  const proposed = {
    editorialStatus: event.to,
    provenance: current.provenance,
    editorialHistory: [...current.editorialHistory, event],
  };
  const validated = editorialFieldsSchema.parse(proposed);

  return { ...currentRecord, ...validated } as T;
}
