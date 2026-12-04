// What the list remembers on this device only (spec FR-8; the legacy's web/app/lib/memory.ts). The offers whose page
// at the source the visitor has opened are drawn as viewed: kept in this browser (`localStorage`), the last 3,000, each
// for 90 days. The offers whose details are open stay open while the tab lives (`sessionStorage`, the last 50). In a
// private window either is kept for the page only. The keys are the legacy's, so marks made on indudex.com stay.
// Nothing of it leaves the browser.

const SEEN = "indudex:seen";
const OPENED = "indudex:opened";
export const SEEN_DAYS = 90;
const SEEN_KEPT = 3000;
const OPENED_KEPT = 50;
const DAY_MS = 24 * 60 * 60 * 1000;

type Clock = () => number;
let clock: Clock = () => Date.now();
const today = () => Math.floor(clock() / DAY_MS);

let seen: Map<string, number> | null = null;
let opened: Set<string> | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

// Each seen offer with the day it was seen; a mark from before the days were kept counts from today.
function seenMap(): Map<string, number> {
  if (seen) return seen;
  seen = new Map();
  try {
    for (const item of JSON.parse(
      localStorage.getItem(SEEN) ?? "[]",
    ) as unknown[]) {
      const [id, day] = Array.isArray(item) ? item : [item, today()];
      if (today() - Number(day) < SEEN_DAYS) seen.set(String(id), Number(day));
    }
  } catch {
    // none, or a private window
  }
  return seen;
}

function openedSet(): Set<string> {
  if (opened) return opened;
  try {
    opened = new Set(
      JSON.parse(sessionStorage.getItem(OPENED) ?? "[]") as string[],
    );
  } catch {
    opened = new Set();
  }
  return opened;
}

export const isSeen = (id: string): boolean => seenMap().has(id);
export function markSeen(id: string) {
  if (seenMap().has(id)) return;
  seenMap().set(id, today());
  try {
    localStorage.setItem(
      SEEN,
      JSON.stringify([...seenMap()].slice(-SEEN_KEPT)),
    );
  } catch {
    // a private window: kept for the page
  }
  tell();
}

export const isOpened = (id: string): boolean => openedSet().has(id);
export function keepOpened(id: string, open: boolean) {
  if (open) openedSet().add(id);
  else openedSet().delete(id);
  try {
    sessionStorage.setItem(
      OPENED,
      JSON.stringify([...openedSet()].slice(-OPENED_KEPT)),
    );
  } catch {
    // a private window: kept for the page
  }
  tell();
}

// For the cards: they redraw when a mark changes.
export function subscribeToMarks(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Forget every mark, in this browser and for the page (009's privacy page: "Forget what I have seen").
export function forgetMarks() {
  seen = new Map();
  opened = new Set();
  try {
    localStorage.removeItem(SEEN);
  } catch {
    // a private window: nothing kept but the page's, now empty
  }
  try {
    sessionStorage.removeItem(OPENED);
  } catch {
    // likewise
  }
  tell();
}

// Tests read the storage again, as a new page would, on a clock of their own.
export function forgetLoadedMarks(newClock: Clock = () => Date.now()) {
  seen = null;
  opened = null;
  clock = newClock;
}
