import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { fold } from "./fold";
import { titleRules } from "./title-rules";

// The legacy's test/titles.test.mjs: the one-pass title index must find exactly what one regular expression per list
// finds. Its generated texts drew from ESCO's titles in the legacy's isco.json; here from the same titles as the
// scrapper publishes them (test-fixtures/family-titles.json).

const T = titleRules(fold);
const titles = JSON.parse(
  readFileSync(
    join(
      process.cwd(),
      "src/features/cv-reader/test-fixtures/family-titles.json",
    ),
    "utf8",
  ),
) as { families: Record<string, { labels: Record<string, string[]> }> };

const both = (lists: Record<string, string[]>, text: string) => {
  const found = T.find(T.index(lists), text);
  return Object.keys(lists).map((id) => ({
    regex: T.matches(T.alternation(lists[id]), text),
    index: found.get(id) ?? [],
  }));
};

describe("fold (Argus's)", () => {
  it("takes accents off and lowers the case, keeping ł and ø", () => {
    expect(fold("Électromécanicien")).toBe("electromecanicien");
    expect(fold("Inżynier ŁÓDŹ")).toBe("inzynier łodz");
    expect(fold("Ingeniør")).toBe("ingeniør");
  });
});

describe("the title index finds what one regex per list finds", () => {
  it.each([
    [
      { a: ["naval architect", "architect"], b: ["architect"] },
      "senior naval architect",
    ],
    [
      { a: ["project engineer"], b: ["engineer manager"] },
      "project engineer manager",
    ],
    [{ a: ["engineer", "test"] }, "test engineer test"],
    [{ a: ["c++ developer", "developer"] }, "senior c++ developer (m/w/d)"],
    [{ a: ["r&d engineer"] }, "r&d engineer"],
    [{ a: ["site engineer"] }, "site   engineer\tlead"],
    [{ a: ["engineer"] }, "engineering manager"],
    [{ a: ["engineer"] }, "engineer"],
    [{ a: ["engineer"] }, ""],
    [{ a: ["2d designer"] }, "x2d designer 2d designer"],
    [{ a: ["aa", "aa aa"] }, "aa aa aa"],
    [{ a: ["ab"] }, "ab-ab"],
    [{ a: ["c++"] }, "c++c++ c++"],
    [{ a: ["Ingénieur Méthodes"] }, fold("Ingénieur méthodes H/F")],
  ])("%j over %j", (lists, text) => {
    for (const { regex, index } of both(lists, text))
      expect(index).toEqual(regex);
  });

  it("finds the longest title of each list, each list on its own", () => {
    const found = T.find(
      T.index({ a: ["naval architect", "architect"], b: ["architect"] }),
      "senior naval architect",
    );
    expect(found.get("a")).toEqual(["naval architect"]);
    expect(found.get("b")).toEqual(["architect"]);
  });

  it("finds nothing with an empty index", () => {
    expect(T.find(T.index({}), "anything").size).toBe(0);
  });

  it("agrees on 4,000 texts made from ESCO's titles (the legacy's seed)", () => {
    let seed = 20260923;
    const rand = (n: number) => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed % n;
    };
    const pick = <T>(list: readonly T[]): T => list[rand(list.length)] as T;
    const families = Object.values(titles.families);
    const lists: Record<string, string[]> = {};
    for (let i = 0; i < 12; i++)
      lists[`L${i}`] = [
        ...new Set(
          families
            .flatMap(
              (family) =>
                family.labels[pick(["en", "es", "de", "fr"] as const)] ?? [],
            )
            .filter(() => rand(40) === 0),
        ),
      ].slice(0, 300);
    const pool = Object.values(lists).flat();
    const glue = [
      " ",
      " - ",
      ", ",
      " / ",
      "  ",
      "\t",
      "(",
      ") ",
      " & ",
      "-",
      "",
      " senior ",
      " (m/w/d) ",
      " | ",
      "+",
    ];
    const index = T.index(lists);
    const alternations = Object.fromEntries(
      Object.entries(lists).map(([id, list]) => [id, T.alternation(list)]),
    );
    let matched = 0;
    const differ: string[] = [];
    for (let n = 0; n < 4000; n++) {
      const parts = Array.from({ length: 1 + rand(4) }, () =>
        T.clean(pick(pool)),
      );
      let text =
        parts.map((part) => pick(glue) + part).join(pick(glue)) + pick(glue);
      if (rand(5) === 0) text = text.slice(rand(4));
      const found = T.find(index, text);
      for (const id of Object.keys(lists)) {
        const want = T.matches(alternations[id] ?? null, text);
        const got = found.get(id) ?? [];
        matched += want.length;
        if (JSON.stringify(want) !== JSON.stringify(got))
          differ.push(`${JSON.stringify(text)} ${id}`);
      }
    }
    expect(matched).toBeGreaterThan(5000);
    expect(differ).toEqual([]);
  });
});

describe("the winners of one text", () => {
  it("drops a title inside a longer one, and an alternative where a list names it", () => {
    expect(
      T.winners([
        { id: "architects", text: "architect", named: true },
        { id: "engineers", text: "naval architect", named: false },
      ]).map((hit) => hit.id),
    ).toEqual(["engineers"]);
    expect(
      T.winners([
        { id: "industrial", text: "ingeniero industrial", named: true },
        { id: "mechanical", text: "ingeniero industrial", named: false },
      ]).map((hit) => hit.id),
    ).toEqual(["industrial"]);
  });
});
