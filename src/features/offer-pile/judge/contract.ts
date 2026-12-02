// What "hide temporary contracts" hides (the legacy's app/lib/contract.ts): temporary and agency work, and those with
// the option to stay (temporary when they start, by Eurostat's definition); internships, freelance and every offer
// that states nothing stay (the legacy's owner, 30 October 2026). `ct` is the kind's letters, then its months.
const TEMPORARY = new Set(["t", "e", "eo", "to"]);

export const contractKind = (ct: unknown): string =>
  String(ct || "").replace(/\d+$/, "");
export const isTemporary = (ct: unknown): boolean =>
  TEMPORARY.has(contractKind(ct));
