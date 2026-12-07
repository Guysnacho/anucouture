/** What every form Server Action returns. */
export type FormState = { ok: boolean; message: string } | null;

export const ok = (message: string): FormState => ({ ok: true, message });
export const fail = (message: string): FormState => ({ ok: false, message });

/** A trimmed, length-capped text field. Anything that is not a string becomes "". */
export function field(data: FormData, name: string, max = 200): string {
  const value = data.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
