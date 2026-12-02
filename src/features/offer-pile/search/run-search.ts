import { decodePlate } from "@/shared/plate/codec";
import {
  isEmptyProfile,
  normaliseProfile,
  type Profile,
} from "@/shared/plate/profile";
import { hashWithoutOlderTown } from "../address/older-plate";
import {
  isNothingAsked,
  readSearchAddress,
  replaceHash,
  type SearchAddress,
} from "../address/search-address";
import { fold } from "../argus/text";
import {
  type JudgedSearch,
  makeJudge,
  type Stage,
  type Verdict,
} from "../judge/judge";
import { newestFirst, sortOffers } from "../judge/order";
import { countryOfArea } from "../narrow/areas";
import {
  isVersionGone,
  type Offer,
  pileFiles,
  type WordFile,
} from "../pile/pile-files";
import { isNotPublished, type LoadedPile, readPile } from "../pile/read-pile";
import { loadShards } from "../shards/load-shards";
import { shardFiles } from "../shards/shard-files";
import {
  compileGazetteer,
  countryNames,
  type Gazetteer,
  type Reading,
  readQuery,
  scopeCountries,
} from "../words/query";
import { offersNumbered, offersWithWords } from "../words/word-index";
import { foldWhenIdle } from "../words/fold-when-idle";
import { companyToken, isExpired } from "../words/words";

// One search from the address to its result (FR-1 to FR-6, FR-14, FR-16; the legacy's useSearch.ts), outside React so
// it is tested on its own: the pile read once, the address and the plate read, the parts the search needs downloaded
// and judged, or, for words alone, the word index searched a page at a time. Each search takes a number: a step that
// finds a newer one stops, so an old answer is never shown. Nothing about the visitor leaves the browser.

// The skilled trades come in every search (the legacy's SHOW_TRADES).
const SHOW_TRADES = true;
// How often a search still downloading shows what it has.
const PARTS_LOOK_MS = 800;
const WORDS_LOOK_MS = 300;
// A page of a words-only search (the legacy's OFFERS_PER_PAGE).
export const OFFERS_PER_PAGE = 40;

// An offer left out, and why (kept only when the address asks, `dbg`).
export type Dropped = { offer: Offer; verdict: Exclude<Verdict, { ok: true }> };

export type SearchResult = {
  // What decides the download: the same key is not downloaded again.
  key: string;
  // The offers kept, judged and in order (before the regions, the window and the words narrow them).
  offers: Offer[];
  // The offers judged (alive, the expired left out).
  judged: number;
  // The parts of the pile, or the word index's blocks, that did not come.
  failed: (string | number)[];
  // How many offers each stage left out.
  stages: Partial<Record<Stage, number>>;
  dropped: Dropped[];
  // The search the offers were judged for, and the words and places read from `q`.
  search: JudgedSearch;
  reading: Reading;
  // The regions chosen in the profile's countries.
  areas: string[];
  // Only the newest offers were downloaded: nothing named a family, a country or a place.
  newestOnly: boolean;
  // The sources read through an intermediary, whose offers are shown apart.
  viaSources: string[];
  // A search with words alone: the numbers of the offers holding them in the whole pile, how many are an
  // intermediary's, how many are downloaded so far, and how many of those were expired.
  words?: { numbers: number[]; via: number; next: number; expired: number };
};

export type SearchState =
  | { status: "loading-pile" }
  | { status: "not-published" }
  | { status: "error"; error: unknown }
  | { status: "nothing-asked" }
  | { status: "unreadable-plate" }
  | {
      status: "searching";
      progress: { done: number; total: number };
      result: SearchResult | null;
    }
  | { status: "done"; result: SearchResult };

export type SearchDependencies = {
  files?: typeof pileFiles;
  // Milliseconds now, for the first looks and "today" (tests set it).
  now?: () => number;
  // The page's language, for the country names the words are matched against.
  locale?: string;
  // Writes the address when an older plate's town moves into the words.
  writeHash?: (hash: string) => void;
};

export function createOfferSearch({
  files = pileFiles,
  now = () => Date.now(),
  locale = "en",
  writeHash = replaceHash,
}: SearchDependencies = {}) {
  let state: SearchState = { status: "loading-pile" };
  // The pile once read, for the screens that list its catalogues and regions (005).
  let loadedPile: LoadedPile | null = null;
  const listeners = new Set<() => void>();
  let pile: Promise<LoadedPile> | null = null;
  let gazetteer: Promise<Gazetteer | null> | null = null;
  let searches = 0;
  let lastHash = "";
  let last: SearchResult | null = null;
  let blocks = new Map<number, Offer[]>();
  const regionNames = new Intl.DisplayNames([locale], { type: "region" });
  const countryName = (cc: string) =>
    /^[a-z]{2}$/.test(cc) && cc !== "xx" && cc !== "zz"
      ? (regionNames.of(cc.toUpperCase()) ?? "")
      : "";

  const set = (next: SearchState) => {
    state = next;
    for (const listener of listeners) listener();
  };
  const today = () => new Date(now()).toISOString().slice(0, 10);

  // The pile, read once; read again after its version is gone.
  const readCurrent = () =>
    (pile ??= readPile(files).then((loaded) => {
      loadedPile = loaded;
      for (const listener of listeners) listener();
      return loaded;
    }));
  const forgetPile = () => {
    pile = null;
    gazetteer = null;
    blocks = new Map();
    last = null;
  };
  // The towns in use and the countries' names, fetched the first time words are typed.
  const loadGazetteer = (loaded: LoadedPile) =>
    (gazetteer ??= files
      .places(loaded.version)
      .then((places) =>
        compileGazetteer(places, countryNames(loaded.catalogues.countries)),
      )
      .catch(() => null));

  // The sources read through an intermediary: their offers are shown apart (FR-11).
  const viaSources = (loaded: LoadedPile) =>
    Object.entries(loaded.index.sources)
      .filter(([, source]) => source.via === true)
      .map(([id]) => id);

  async function run(hash: string, retried = false): Promise<void> {
    const search = ++searches;
    lastHash = hash;
    const current = () => search === searches;
    let loaded: LoadedPile;
    try {
      loaded = await readCurrent();
    } catch (error) {
      pile = null;
      if (current())
        set(
          isNotPublished(error)
            ? { status: "not-published" }
            : { status: "error", error },
        );
      return;
    }
    if (!current()) return;
    const address = readSearchAddress(hash);
    let profile: Profile = normaliseProfile({});
    if (address.plate) {
      try {
        profile = decodePlate(address.plate, loaded.ids);
      } catch {
        set({ status: "unreadable-plate" });
        return;
      }
    }
    const moved = hashWithoutOlderTown(address, profile, loaded.ids);
    if (moved !== null) {
      writeHash(moved);
      return;
    }
    if (isNothingAsked(isEmptyProfile(profile), address)) {
      set({ status: "nothing-asked" });
      return;
    }
    try {
      await searchFor(search, loaded, address, profile);
    } catch (error) {
      if (isVersionGone(error) && !retried) {
        forgetPile();
        if (current()) await run(hash, true);
        return;
      }
      if (current()) set({ status: "error", error });
    }
  }

  async function searchFor(
    search: number,
    loaded: LoadedPile,
    address: SearchAddress,
    profile: Profile,
  ) {
    const current = () => search === searches;
    const areas = address.areas.filter((code) =>
      profile.countries.includes(countryOfArea(code)),
    );
    // A company from the directory: its offers alone, found by its key; no town is read in its name.
    const reading: Reading =
      address.co && address.q
        ? {
            words: [companyToken(address.q)].filter(Boolean),
            placeWords: [],
            towns: [],
            countries: [],
            said: [],
          }
        : readQuery(address.q, address.q ? await loadGazetteer(loaded) : null);
    if (!current()) return;
    const wordsOnly =
      reading.words.length > 0 &&
      isEmptyProfile(profile) &&
      !reading.towns.length &&
      !reading.countries.length;
    const key = JSON.stringify([
      loaded.version,
      address.plate,
      reading.towns.map((town) => [town.lat, town.lon]),
      reading.countries,
      reading.said,
      reading.towns.length ? address.r : 0,
      reading.words.length > 0,
      areas,
      wordsOnly ? reading.words : [],
    ]);
    const judged: JudgedSearch = {
      ...profile,
      countries: [...new Set([...profile.countries, ...reading.countries])],
      remote: profile.remote,
      places: reading.towns,
      said: reading.said,
      km: address.r,
    };
    // The same search already done: only the words read may have changed, which narrow without a download.
    if (last?.key === key) {
      last = { ...last, reading, search: judged };
      set({ status: "done", result: last });
      return;
    }
    if (wordsOnly)
      return searchWords(search, loaded, key, judged, reading, areas);

    // The parts of the pile: the profile's, and those the places read reach (a town's distance may cross a border).
    const reach =
      reading.towns.length || reading.countries.length
        ? scopeCountries(
            reading,
            (await loadGazetteer(loaded)) as Gazetteer,
            address.r,
          )
        : [];
    if (!current()) return;
    const scope = {
      families: profile.families,
      countries: [...new Set([...profile.countries, ...reach])],
      remote: profile.remote || (!profile.countries.length && !reach.length),
      onlyRemote: profile.remote && !profile.countries.length && !reach.length,
    };
    const parts = shardFiles(loaded.index, scope, {
      words: reading.words.length > 0,
      optional: SHOW_TRADES || reading.words.length > 0,
    });
    const newestOnly = parts.some((part) =>
      loaded.index.latest.files.includes(part),
    );
    const judge =
      !isEmptyProfile(profile) ||
      reading.towns.length ||
      reading.countries.length
        ? makeJudge(judged, loaded.catalogues.seniority)
        : null;
    const verdicts = new Map<string, Verdict>();
    const settle = (
      offers: Offer[],
      failed: string[],
      partial: boolean,
    ): SearchResult => {
      const alive = offers.filter((offer) => !isExpired(offer, today()));
      const stages: Partial<Record<Stage, number>> = {};
      const dropped: Dropped[] = [];
      let kept: Offer[] = alive;
      if (judge) {
        kept = [];
        for (const offer of alive) {
          // While parts are still coming each offer is judged once; the last look judges them all again, an offer
          // found in two parts with both parts' families.
          let verdict = partial ? verdicts.get(offer.id) : undefined;
          if (!verdict) {
            verdict = judge(offer);
            verdicts.set(offer.id, verdict);
          }
          if (verdict.ok) kept.push(offer);
          else {
            stages[verdict.stage] = (stages[verdict.stage] ?? 0) + 1;
            if (address.dbg) dropped.push({ offer, verdict });
          }
        }
        kept = sortOffers(kept, judged, now());
      } else kept = newestFirst(kept);
      return {
        key,
        offers: kept,
        judged: alive.length,
        failed,
        stages,
        dropped,
        search: judged,
        reading,
        areas,
        newestOnly,
        viaSources: viaSources(loaded),
      };
    };

    set({
      status: "searching",
      progress: { done: 0, total: parts.length },
      result: null,
    });
    let looked = -Infinity;
    const { offers, failed, errors } = await loadShards(
      parts,
      (part) => files.offers(loaded.version, part),
      (done, total, soFar) => {
        if (!current()) return;
        let result = state.status === "searching" ? state.result : null;
        if (done < total && now() - looked >= PARTS_LOOK_MS) {
          looked = now();
          result = settle(soFar(), [], true);
        }
        set({ status: "searching", progress: { done, total }, result });
      },
    );
    if (!current()) return;
    const gone = errors.find(isVersionGone);
    if (gone) throw gone;
    last = settle(offers, failed, false);
    set({ status: "done", result: last });
    // Ready for the words the visitor may type next.
    void foldWhenIdle(last.offers, countryName, current);
  }

  async function searchWords(
    search: number,
    loaded: LoadedPile,
    key: string,
    judged: JudgedSearch,
    reading: Reading,
    areas: string[],
  ) {
    const manifest = loaded.index.words;
    set({ status: "searching", progress: { done: 0, total: 1 }, result: null });
    const fetchWords = <File extends WordFile>(path: string) =>
      files.words<File>(loaded.version, path);
    const numbers = await offersWithWords(
      manifest,
      reading.words,
      fetchWords,
      (cc) => fold(countryName(cc)),
    );
    if (search !== searches) return;
    last = {
      key,
      offers: [],
      judged: 0,
      failed: [],
      stages: {},
      dropped: [],
      search: judged,
      reading,
      areas,
      newestOnly: false,
      viaSources: viaSources(loaded),
      words: {
        numbers,
        via: numbers.filter((n) => n >= manifest.via).length,
        next: 0,
        expired: 0,
      },
    };
    await nextPage(search, loaded);
  }

  // The next page of a words-only search, its first offers shown as soon as their blocks are in. One page at a time.
  async function nextPage(search: number, loaded: LoadedPile) {
    const was = last;
    if (!was?.words || search !== searches) return;
    const { numbers, next } = was.words;
    const page = numbers.slice(next, next + OFFERS_PER_PAGE);
    const before = was.offers;
    let looked = now();
    const fetchWords = <File extends WordFile>(path: string) =>
      files.words<File>(loaded.version, path);
    set({ status: "searching", progress: { done: 0, total: 1 }, result: was });
    const { offers, failed } = await offersNumbered(
      loaded.index.words,
      page,
      fetchWords,
      blocks,
      (done, total, soFar) => {
        if (search !== searches) return;
        let result: SearchResult = was;
        if (done < total && now() - looked >= WORDS_LOOK_MS) {
          looked = now();
          result = {
            ...was,
            offers: [
              ...before,
              ...soFar().filter((offer) => !isExpired(offer, today())),
            ],
          };
        }
        set({ status: "searching", progress: { done, total }, result });
      },
    );
    if (search !== searches) return;
    const alive = offers.filter((offer) => !isExpired(offer, today()));
    last = {
      ...was,
      offers: [...before, ...alive],
      judged: was.judged + alive.length,
      failed: [...was.failed, ...failed],
      words: {
        ...was.words,
        next: next + page.length,
        expired: was.words.expired + offers.length - alive.length,
      },
    };
    set({ status: "done", result: last });
  }

  // Shared by the screens: the next page of a words-only search, and the last search once more after an error.
  async function more() {
    if (state.status !== "done" || !state.result.words || !pile) return;
    const { numbers, next } = state.result.words;
    if (next >= numbers.length) return;
    await nextPage(searches, await pile);
  }

  return {
    run: (hash: string) => run(hash),
    more,
    retry: () => run(lastHash),
    getState: () => state,
    getPile: () => loadedPile,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    countryName,
  };
}

export type OfferSearch = ReturnType<typeof createOfferSearch>;
