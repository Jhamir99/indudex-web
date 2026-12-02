// The form a town's name and a visitor's words are compared in (the legacy's app/lib/name-key.ts): no accents, lower
// case, the letters no accent-stripping takes apart spelt the way people type them without the key (ø → o, ß → ss),
// anything else a single space.
const LATIN: Record<string, string> = {
  ø: "o",
  æ: "ae",
  œ: "oe",
  ß: "ss",
  ł: "l",
  đ: "d",
  ð: "d",
  þ: "th",
  ı: "i",
  ħ: "h",
};

// The letters alone, folded, everything else as it was: what a company's name is read in too.
export const foldLetters = (text: unknown): string =>
  String(text || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[øæœßłđðþıħ]/g, (letter) => LATIN[letter] ?? letter);

export const nameKey = (text: unknown): string =>
  foldLetters(text)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

// Whether a text names one of the keys as whole words, and not as a piece of a longer name joined by a hyphen
// ("Baden" is not in "Baden-Württemberg", "Saint-Étienne" is itself).
export function namesAny(text: string, keys: readonly string[]): boolean {
  const words: string[] = [];
  const hyphen: boolean[] = [];
  let end = 0;
  for (const match of String(text || "").matchAll(/[\p{L}\p{N}]+/gu)) {
    hyphen.push(/^[-‐‑]$/.test(text.slice(end, match.index)));
    words.push(nameKey(match[0]));
    end = match.index + match[0].length;
  }
  hyphen.push(false);
  return keys.some((key) => {
    const parts = key.split(" ");
    for (let i = 0; i + parts.length <= words.length; i++)
      if (
        !hyphen[i] &&
        !hyphen[i + parts.length] &&
        parts.every((part, j) => words[i + j] === part)
      )
        return true;
    return false;
  });
}

// A name's forms: its key, and the German and Nordic spelling without those letters ("Muenchen", "Koeln", "Aarhus",
// "Tromsoe") when it has them.
const SPELT: Record<string, string> = {
  ä: "ae",
  ö: "oe",
  ü: "ue",
  å: "aa",
  ø: "oe",
};
export function nameKeys(text: unknown): string[] {
  const key = nameKey(text);
  const spelt = /[äöüåø]/i.test(String(text))
    ? nameKey(
        String(text)
          .toLowerCase()
          .replace(/[äöüåø]/g, (letter) => SPELT[letter] ?? letter),
      )
    : key;
  return spelt === key ? [key] : [key, spelt];
}
