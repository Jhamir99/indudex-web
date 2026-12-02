// Copied from Argus v1.11.0 (github.com/JustJans/argus, tag v1.11.0, commit f0585cccf83511d7c299027c01609eaec3254a77),
// server-bot/text.mjs, with only types and imports added (offer pile spec FR-9). Do not change its behaviour here:
// copy a newer Argus whole instead.
//
// MIT License. Copyright (c) 2026 Argus contributors. Permission is hereby granted, free of charge, to any person
// obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software
// without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute,
// sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so,
// subject to the following conditions: The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
// EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE
// AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
// SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

// ➤ The three text helpers every module needs, in one home: accent folding and the
// ➤ title-key normalisation shared by scan and housekeep, so the two ends cannot drift.

// ➤ Accents off, case kept ("Électromécanicien" → "Electromecanicien"), for where case
// ➤ still carries meaning: a regex written in capitals, a company name about to be
// ➤ capitalised word by word.
export const unaccent = (s: unknown): string => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');

// ➤ Accents off AND lower case: the comparison form for everything that matches words —
// ➤ filter terms, veto chips, ESCO labels, mail phrases. Applied to BOTH sides, or
// ➤ accented terms silently stop matching accented text and a filter opens instead of
// ➤ closing.
export const fold = (s: unknown): string => unaccent(s).toLowerCase();

// ➤ A title reduced to what identifies the ROLE, for telling a re-post from a new vacancy:
// ➤ gender tags ("(m/w/d)", "(x w m)", "(all genders)") and schedules ("80-100%") go,
// ➤ dashes are unified, whitespace collapsed, trailing punctuation dropped. Case is
// ➤ lowered but accents KEPT — a key is only compared with a key built the same way. The
// ➤ gender-tag pattern has no ambiguous repetition: an optional separator backtracks
// ➤ exponentially on "(m m m m …" with no closing paren, and titles come from the boards;
// ➤ separators are one mandatory run, and a fused "(mwd)" has its own branch.
export function titleKey(s: unknown): string {
  return String(s).toLowerCase()
    .replace(/\(\s*(?:[mwfdxhv](?:[\s/|,.]+[mwfdxhv])+|[mwfdxhv]{2,}|all\s*genders?|gn)\s*\)/gi, ' ')
    .replace(/\b\d{2,3}\s*[-–]\s*\d{2,3}\s*%|\b\d{2,3}\s*%/g, ' ')
    .replace(/[–—]/g, '-').replace(/\s+/g, ' ').replace(/[\s,.;:-]+$/, '').trim();
}
