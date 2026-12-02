import type {
  Offer,
  OffersBlock,
  PileIndex,
  WordCountry,
  WordFile,
  WordPairs,
  WordPieces,
} from "../pile/pile-files";
import { holdsWord } from "./words";

// A search with words and nothing else, over the whole pile (FR-14; the legacy's app/lib/word-index.ts): every word of
// the offers' titles, employers and places, each with the numbers of the offers that hold it, in small files the
// browser fetches only for the words typed. The offers are numbered newest first, the intermediaries' after the rest,
// and kept in blocks of consecutive numbers.

type Manifest = PileIndex["words"];
// A version's word file by its path ("words/t-17.json"), parsed.
export type FetchWordFile = <File extends WordFile>(
  path: string,
) => Promise<File>;

// Which file a piece of a word goes to (FNV-1a over its code points).
export function bucketOf(piece: string, buckets: number): number {
  let hash = 2166136261;
  for (const letter of piece) {
    hash ^= letter.codePointAt(0) as number;
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash % buckets;
}

// The three-letter pieces of a word, in order.
export function piecesOf(word: string): string[] {
  const letters = [...word];
  const out: string[] = [];
  for (let k = 0; k + 3 <= letters.length; k++)
    out.push(letters.slice(k, k + 3).join(""));
  return out;
}

// Ascending numbers, written as the gaps between them, each gap in 7-bit groups (the lowest first, the high bit
// saying another follows), in base64.
export function decodeNumbers(text: string | undefined): number[] {
  const raw = atob(text ?? "");
  const out: number[] = [];
  let previous = -1;
  let gap = 0;
  let scale = 1;
  for (let i = 0; i < raw.length; i++) {
    const byte = raw.charCodeAt(i);
    gap += (byte & 127) * scale;
    if (byte & 128) {
      scale *= 128;
      continue;
    }
    previous += gap;
    out.push(previous);
    gap = 0;
    scale = 1;
  }
  return out;
}

// Two ascending lists → the numbers in both.
function both(a: readonly number[], b: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    const x = a[i] as number;
    const y = b[j] as number;
    if (x === y) {
      out.push(x);
      i++;
      j++;
    } else if (x < y) i++;
    else j++;
  }
  return out;
}

// The numbers of the offers holding every word (folded, two letters or more), ascending. countryText(cc): the
// country's name as the page shows it, folded: a word part of it is held by every offer of that country.
export async function offersWithWords(
  manifest: Manifest,
  words: readonly string[],
  fetchFile: FetchWordFile,
  countryText: (cc: string) => string = () => "",
): Promise<number[]> {
  const folder = manifest.dir;
  const lists = await Promise.all(
    words.map(async (word) => {
      const found = new Set<number>();
      if ([...word].length === 2) {
        const file = await fetchFile<WordPairs>(
          `${folder}/b-${bucketOf(word, manifest.pairs)}.json`,
        );
        for (const n of decodeNumbers(file.p[word])) found.add(n);
      } else {
        const pieces = piecesOf(word).map((piece) =>
          bucketOf(piece, manifest.buckets),
        );
        const smallest = pieces.reduce(
          (best, bucket) =>
            (manifest.sizes[bucket] ?? 0) < (manifest.sizes[best] ?? 0)
              ? bucket
              : best,
          pieces[0] ?? 0,
        );
        const file = await fetchFile<WordPieces>(
          `${folder}/t-${smallest}.json`,
        );
        // A company's key is for its own search: a word is looked for in the offer's text, as matchesWords does
        // ("orsted" is not in "Ørsted", though its key is @orsted).
        const holds =
          word[0] === "@"
            ? (indexed: string) => indexed === word
            : (indexed: string) =>
                indexed[0] !== "@" && holdsWord(indexed, word);
        file.w.forEach((indexed, i) => {
          if (holds(indexed))
            for (const n of decodeNumbers(file.p[i])) found.add(n);
        });
      }
      const countries =
        word[0] === "@"
          ? []
          : manifest.countries.filter((cc) => holdsWord(countryText(cc), word));
      for (const file of await Promise.all(
        countries.map((cc) => fetchFile<WordCountry>(`${folder}/c-${cc}.json`)),
      ))
        for (const n of decodeNumbers(file.p)) found.add(n);
      return [...found].sort((a, b) => a - b);
    }),
  );
  return lists.length ? lists.reduce(both) : [];
}

// The offers of the numbers whose blocks are in, in order: up to the first missing, or all of them (a block that
// failed only leaves its own out).
function upTo(
  manifest: Manifest,
  numbers: readonly number[],
  blocks: Map<number, Offer[]>,
  all = false,
): Offer[] {
  const out: Offer[] = [];
  for (const n of numbers) {
    const block = blocks.get(Math.floor(n / manifest.block));
    if (!block) {
      if (all) continue;
      break;
    }
    const offer = block[n % manifest.block];
    if (offer) out.push(offer);
  }
  return out;
}

export type BlockProgress = (
  done: number,
  total: number,
  soFar: () => Offer[],
) => void;

// The offers behind some numbers, in their order: the blocks they are in, eight at a time, the first numbers' first.
// `blocks` is kept between calls, so a block fetched once is not fetched again. After each block, onBlock(done, total,
// soFar), soFar() giving the offers in order up to the first whose block is still coming.
export async function offersNumbered(
  manifest: Manifest,
  numbers: readonly number[],
  fetchFile: FetchWordFile,
  blocks: Map<number, Offer[]>,
  onBlock: BlockProgress = () => {},
): Promise<{ offers: Offer[]; failed: number[] }> {
  const wanted = [
    ...new Set(numbers.map((n) => Math.floor(n / manifest.block))),
  ].filter((k) => !blocks.has(k));
  const failed: number[] = [];
  let done = 0;
  const queue = [...wanted];
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let k = queue.shift(); k !== undefined; k = queue.shift()) {
        try {
          blocks.set(
            k,
            (await fetchFile<OffersBlock>(`${manifest.dir}/o-${k}.json`))
              .offers,
          );
        } catch {
          failed.push(k);
        }
        onBlock(++done, wanted.length, () => upTo(manifest, numbers, blocks));
      }
    }),
  );
  return { offers: upTo(manifest, numbers, blocks, true), failed };
}
