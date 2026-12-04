import type { CompanyRow } from "../rows/companies";
import { cardKey } from "../rows/card-key";

// A row's own key in the list (a register company's has its country: two "Siemens SA" are two rows), and the key its
// card is filed under.
export const rowKey = (row: CompanyRow) =>
  row.country ? `${row.country}:${row.name}` : row.name;
export const cardKeyOf = (row: CompanyRow) => cardKey(row.name, row.country);
