import { plateFromHash } from "@/shared/plate/address/plate-in-address";

// The search's parts of the address after `#` (FR-2; the legacy's web/app/features/search/hash.ts), beside the plate's
// `p`: q = the words typed, r = the distance around the towns typed (when not 100 km), a = the regions or provinces
// chosen (NUTS codes), all = the newest offers were asked for with nothing set, co = the words are a company's name,
// dbg = show why each offer was left out. The legacy's names, so its links keep working.

export const RADIUS = 100;
// The distances the controls offer; any other in an address is the usual one.
export const DISTANCES = [25, 50, 100, 200] as const;

export type SearchAddress = {
  plate: string;
  q: string;
  r: number;
  areas: string[];
  all: boolean;
  co: boolean;
  dbg: boolean;
};

// An area's code as the address writes it: two letters and up to four more.
export const isAreaCode = (code: string): boolean =>
  /^[A-Z]{2}[A-Z0-9]{1,4}$/.test(code);

const distance = (r: string | null) => {
  const km = Number(r);
  return (DISTANCES as readonly number[]).includes(km) ? km : RADIUS;
};

export function readSearchAddress(hash: string): SearchAddress {
  const parts = new URLSearchParams(hash.replace(/^#/, ""));
  return {
    plate: plateFromHash(hash),
    q: (parts.get("q") ?? "").trim(),
    r: distance(parts.get("r")),
    areas: (parts.get("a") ?? "").split(",").filter(isAreaCode),
    all: parts.has("all"),
    co: parts.has("co"),
    dbg: parts.has("dbg"),
  };
}

export type AddressParts = {
  p?: string;
  q?: string;
  r?: string;
  a?: string;
  all?: string;
  co?: string;
  dbg?: string;
};

// The hash of these parts, the empty ones left out; "" when nothing is left.
export function hashOf(parts: AddressParts): string {
  const out = new URLSearchParams();
  for (const [key, value] of Object.entries(parts))
    if (value) out.set(key, value);
  const text = out.toString();
  return text ? `#${text}` : "";
}

// Writes the hash and says so to whoever follows it (neither replaceState nor pushState fires `hashchange`), as the
// plate's writePlate does. A change of the filters or the words replaces the entry; a search the visitor asks for adds
// one, so Back returns to the previous search (005 FR-2). The same hash pushed again still says so: Search with
// nothing changed searches anyway.
function writeHash(hash: string, add: boolean) {
  if (!add && hash === window.location.hash) return;
  const oldURL = window.location.href;
  const { pathname, search } = window.location;
  const url = `${pathname}${search}${hash}`;
  if (add && hash !== window.location.hash)
    window.history.pushState(null, "", url);
  // null, never history.state: Next's router (which keeps its own copy of the address and writes it back when it next
  // draws) is told of the change only when its state is not passed in; it copies that state into the entry itself.
  else window.history.replaceState(null, "", url);
  window.dispatchEvent(
    new HashChangeEvent("hashchange", { oldURL, newURL: window.location.href }),
  );
}
export const replaceHash = (hash: string) => writeHash(hash, false);
export const pushHash = (hash: string) => writeHash(hash, true);

// Nothing asked (FR-4): no filter in the plate, no words and no `all`. The first page shows its own content (008).
export const isNothingAsked = (
  emptyProfile: boolean,
  address: SearchAddress,
): boolean => emptyProfile && !address.q && !address.all;
