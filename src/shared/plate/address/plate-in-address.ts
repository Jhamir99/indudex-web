// The plate lives in the address after `#`, as `p=<plate>`, next to the other
// parts the search keeps there (`q`, `r`, `a`, … from 004 on). Browsers never
// send what follows `#` to a server, which is how the profile stays off them.

const PLATE_PART = "p";

function partsOf(hash: string): URLSearchParams {
  return new URLSearchParams(hash.replace(/^#/, ""));
}

// The plate in an address's hash, or "" when there is none.
export function plateFromHash(hash: string): string {
  return (partsOf(hash).get(PLATE_PART) ?? "").trim();
}

// The hash with this plate in it, the other parts kept; an empty plate takes
// `p` out, and a hash left with nothing is "".
export function hashWithPlate(hash: string, plate: string): string {
  const parts = partsOf(hash);
  if (plate) parts.set(PLATE_PART, plate);
  else parts.delete(PLATE_PART);
  const text = parts.toString();
  return text ? `#${text}` : "";
}

// Puts the plate in the page's address without a new entry in the history, so
// Back leaves the page rather than stepping through each filter. replaceState
// fires no `hashchange`, which the language menu and usePlate follow, so it is
// fired here.
export function writePlate(plate: string) {
  const oldURL = window.location.href;
  const hash = hashWithPlate(window.location.hash, plate);
  if (hash === window.location.hash) return;

  const { pathname, search } = window.location;
  // null, not history.state: Next's router is told of a write only when its own state is not passed in, and an
  // entry it was not told of is written back over later with its older address (found by e2e under load).
  window.history.replaceState(null, "", `${pathname}${search}${hash}`);
  window.dispatchEvent(
    new HashChangeEvent("hashchange", { oldURL, newURL: window.location.href }),
  );
}
