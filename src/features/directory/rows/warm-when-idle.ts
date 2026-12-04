// Works the Index's rows out while the browser is idle, a chunk at a time (as 004's foldWhenIdle folds offers), so the
// first search over 50,000 rows does not pay for working them all out at once (010 T011: 1.5 to 1.7 s held, with the
// CPU slowed four times, the first time a word was typed). A row's getters keep what they work out (companies.ts).
// Stops when keepGoing says the page moved on. Where there is no requestIdleCallback (Safari, tests), a chunk runs
// after each turn of the event loop.

const CHUNK = 500;

type IdleDeadline = { timeRemaining: () => number };
const whenIdle = (run: (deadline?: IdleDeadline) => void) => {
  if (typeof requestIdleCallback === "function") requestIdleCallback(run);
  else setTimeout(run, 0);
};

export function warmWhenIdle<Item>(
  items: readonly Item[],
  warm: (item: Item) => void,
  keepGoing: () => boolean,
): Promise<void> {
  return new Promise((done) => {
    let next = 0;
    const step = (deadline?: IdleDeadline) => {
      if (!keepGoing()) return done();
      const end = next + CHUNK;
      while (
        next < items.length &&
        (deadline ? deadline.timeRemaining() > 1 : next < end)
      ) {
        const item = items[next++];
        if (item !== undefined) warm(item);
      }
      if (next < items.length) whenIdle(step);
      else done();
    };
    whenIdle(step);
  });
}
