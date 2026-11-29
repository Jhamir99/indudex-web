import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "globals.css"), "utf8");

// The declarations of the first rule that `selector` opens, one per entry, in order.
function declarationsOf(selector: string): string[] {
  const start = css.indexOf(`${selector} {`);
  expect(start, `${selector} is in globals.css`).toBeGreaterThan(-1);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  return body
    .split(";")
    .map((declaration) => declaration.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

describe("globals.css", () => {
  it("has the same dark tokens under .dark and under the system's dark setting", () => {
    expect(declarationsOf(":root:not(.light, .dark)")).toEqual(
      declarationsOf(".dark"),
    );
  });
});
