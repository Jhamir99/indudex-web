import { describe, expect, it } from "vitest";
import { warmWhenIdle } from "./warm-when-idle";

// The Index's rows worked out ahead, in chunks (010 T011).

describe("warming rows while idle", () => {
  it("works every row out, a chunk at a time", async () => {
    const seen: number[] = [];
    await warmWhenIdle(
      Array.from({ length: 1234 }, (_, i) => i),
      (i) => seen.push(i),
      () => true,
    );
    expect(seen).toHaveLength(1234);
  });

  it("stops when the page has moved on", async () => {
    const seen: number[] = [];
    let live = true;
    const warming = warmWhenIdle(
      Array.from({ length: 5000 }, (_, i) => i),
      (i) => {
        seen.push(i);
        if (i === 600) live = false;
      },
      () => live,
    );
    await warming;
    expect(seen.length).toBeLessThan(5000);
  });
});
