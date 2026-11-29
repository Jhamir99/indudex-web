import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import es from "../../messages/es.json";
import ca from "../../messages/ca.json";

// Every message by its dotted key.
function entriesOf(messages: object, prefix = ""): [string, string][] {
  return Object.entries(messages).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === "object" && value !== null
      ? entriesOf(value, path)
      : [[path, String(value)]];
  });
}

// The rich-text tags (<link>) and placeholders ({name}) a message uses: a
// translation that drops or renames one breaks what the page renders.
function markupOf(message: string): string[] {
  return (message.match(/<\/?\w+>|\{\w+\}/g) ?? []).sort();
}

describe("translations", () => {
  const english = new Map(entriesOf(en));

  describe.each([
    ["es", es],
    ["ca", ca],
  ])("%s", (_locale, messages) => {
    const translated = new Map(entriesOf(messages));

    it("has exactly the same keys as en", () => {
      expect([...translated.keys()].sort()).toEqual([...english.keys()].sort());
    });

    it("keeps the tags and placeholders of every en message", () => {
      for (const [key, message] of translated) {
        expect(markupOf(message), key).toEqual(
          markupOf(english.get(key) ?? ""),
        );
      }
    });
  });
});
