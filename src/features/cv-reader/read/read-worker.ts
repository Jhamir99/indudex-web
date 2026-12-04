// The reading off the page's thread (007 T008: the first reading's trie over 51,000 titles and the parsing of their
// 2 MB held the page half a second with the CPU slowed four times). The page sends the titles' text once per version
// and each CV's text; nothing here asks the network or keeps a CV.
import type { Catalogues } from "@/features/offer-pile";
import { type CvSuggestions, type FamilyTitles, readCv } from "./read-cv";

export type WorkerAsk =
  | { kind: "titles"; version: string; text: string }
  | {
      kind: "read";
      id: number;
      version: string;
      text: string;
      catalogues: Pick<Catalogues, "degrees" | "languages">;
    };
export type WorkerAnswer =
  { id: number; found: CvSuggestions } | { id: number; failed: true };

const scope = self as unknown as {
  addEventListener(
    type: "message",
    listen: (event: MessageEvent<WorkerAsk>) => void,
  ): void;
  postMessage(answer: WorkerAnswer): void;
};
// The titles by version, parsed once; the trie is kept by readCv for the same object.
const titles = new Map<string, FamilyTitles>();

scope.addEventListener("message", ({ data }) => {
  if (data.kind === "titles") {
    if (!titles.has(data.version))
      titles.set(data.version, JSON.parse(data.text) as FamilyTitles);
    return;
  }
  try {
    const found = readCv(data.text, {
      ...data.catalogues,
      titles: titles.get(data.version) ?? null,
    });
    scope.postMessage({ id: data.id, found });
  } catch {
    scope.postMessage({ id: data.id, failed: true });
  }
});
