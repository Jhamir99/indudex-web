// What a visitor pastes into the search bar may be a plate: alone, with `p=`
// or `#p=` in front, or inside a whole address copied from the bar
// (https://…/es#q=naval&p=…).
import { checkedBody } from "../codec";
import { plateFromHash } from "./plate-in-address";

// Whether the text is a plate: its base64url and checksum check out. Stricter
// than the legacy's test (8 or more base64url letters), which took a word
// such as "engineering" for a plate; no word passes the checksum. A plate of
// a version this site cannot read is still a plate: the decoder says why.
export function isPlate(text: string): boolean {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return false;
  try {
    checkedBody(text);
    return true;
  } catch {
    return false;
  }
}

// The plate in what was pasted, or null when it holds none.
export function plateFromPasted(pasted: string): string | null {
  const text = pasted.trim();
  const hash = text.includes("#") ? text.slice(text.indexOf("#")) : text;
  const candidate = /^#?\w+=/.test(hash) ? plateFromHash(hash) : hash;
  return isPlate(candidate) ? candidate : null;
}
