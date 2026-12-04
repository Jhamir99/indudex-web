import type { LoadedPile } from "@/features/offer-pile";
import { api } from "@/lib/api/client";
import { type CvSuggestions, type FamilyTitles, readCv } from "./read-cv";
import type { WorkerAnswer, WorkerAsk } from "./read-worker";

// What a CV's text suggests, with the version's job titles (spec FR-5 to FR-7, FR-13): in a Web Worker where the
// browser has one (the page stays usable while the titles are parsed and indexed, 007 T008), else on this thread
// (tests). The titles are downloaded here, as text, the first time a CV is read, once per version.

export type Suggest = (
  text: string,
  pile: LoadedPile,
) => Promise<CvSuggestions>;

// The titles' text of each version, asked once; a failed download is forgotten, so the next CV asks again.
const titlesByVersion = new Map<string, Promise<string>>();
export function titlesTextOf(version: string): Promise<string> {
  let titles = titlesByVersion.get(version);
  if (!titles) {
    titles = api
      .GET("/pile/{version}/catalogues/{file}", {
        params: { path: { version, file: "family-titles.json" } },
        parseAs: "text",
      })
      .then(({ data, error }) => {
        if (error || typeof data !== "string") throw new Error("no titles");
        return data;
      });
    titlesByVersion.set(version, titles);
    titles.catch(() => titlesByVersion.delete(version));
  }
  return titles;
}
// Tests start each case with nothing downloaded.
export const forgetTitles = () => titlesByVersion.clear();

const parsed = new Map<string, FamilyTitles>();
export const suggestHere: Suggest = async (text, pile) => {
  const titles = await titlesTextOf(pile.version);
  let found = parsed.get(pile.version);
  if (!found)
    parsed.set(pile.version, (found = JSON.parse(titles) as FamilyTitles));
  return readCv(text, { ...pile.catalogues, titles: found });
};

let worker: {
  post: (ask: WorkerAsk) => void;
  waiting: Map<number, (answer: WorkerAnswer) => void>;
  sent: Set<string>;
} | null = null;
let asked = 0;
function readingWorker() {
  if (!worker) {
    const thread = new Worker(new URL("./read-worker.ts", import.meta.url), {
      type: "module",
    });
    const waiting = new Map<number, (answer: WorkerAnswer) => void>();
    thread.addEventListener(
      "message",
      ({ data }: MessageEvent<WorkerAnswer>) => {
        waiting.get(data.id)?.(data);
        waiting.delete(data.id);
      },
    );
    thread.addEventListener("error", () => {
      for (const [id, answer] of waiting) answer({ id, failed: true });
      waiting.clear();
      worker = null;
    });
    worker = {
      post: (ask) => thread.postMessage(ask),
      waiting,
      sent: new Set(),
    };
  }
  return worker;
}

export const suggestInWorker: Suggest = async (text, pile) => {
  const titles = await titlesTextOf(pile.version);
  const reader = readingWorker();
  if (!reader.sent.has(pile.version)) {
    reader.post({ kind: "titles", version: pile.version, text: titles });
    reader.sent.add(pile.version);
  }
  const id = ++asked;
  const answer = await new Promise<WorkerAnswer>((resolve) => {
    reader.waiting.set(id, resolve);
    reader.post({
      kind: "read",
      id,
      version: pile.version,
      text,
      catalogues: {
        degrees: pile.catalogues.degrees,
        languages: pile.catalogues.languages,
      },
    });
  });
  if ("failed" in answer) throw new Error("reading failed");
  return answer.found;
};

export const defaultSuggest: Suggest = (text, pile) =>
  (typeof Worker === "undefined" ? suggestHere : suggestInWorker)(text, pile);
