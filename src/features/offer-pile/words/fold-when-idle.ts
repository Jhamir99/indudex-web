import type { Offer } from "../pile/pile-files";
import { foldedText } from "./words";

// Folds a result's offers while the browser is idle, a chunk at a time, so the first word typed over a long list does
// not pay for folding them all (offer pile T014: 244 ms for 20,000 offers on a phone's CPU, the first key alone).
// Stops as soon as keepGoing says a newer search began. Where the browser has no requestIdleCallback (Safari, tests),
// a chunk runs after each turn of the event loop.

const CHUNK = 500;

type IdleDeadline = { timeRemaining: () => number };
const whenIdle = (run: (deadline?: IdleDeadline) => void) => {
  if (typeof requestIdleCallback === "function") requestIdleCallback(run);
  else setTimeout(run, 0);
};

export function foldWhenIdle(
  offers: readonly Offer[],
  countryName: (cc: string) => string,
  keepGoing: () => boolean,
): Promise<void> {
  return new Promise((done) => {
    let next = 0;
    const step = (deadline?: IdleDeadline) => {
      if (!keepGoing()) return done();
      const end = next + CHUNK;
      while (
        next < offers.length &&
        (deadline ? deadline.timeRemaining() > 1 : next < end)
      ) {
        const offer = offers[next++];
        if (offer) foldedText(offer, countryName);
      }
      if (next < offers.length) whenIdle(step);
      else done();
    };
    whenIdle(step);
  });
}
