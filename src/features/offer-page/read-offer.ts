import "server-only";
import { cache } from "react";
import {
  bucketOf,
  type Catalogues,
  type GoneOffer,
  type Offer,
  type OfferLookup,
  type PileIndex,
  PileRequestError,
  pileFilesOf,
  readPile,
} from "@/features/offer-pile";
import { serverApi } from "@/lib/api/server";
import { similarHash } from "./similar-search";

// One offer by its id, read on the site's server (spec FR-1 to FR-4): the current pile, then the one file the processor
// filed the id in (indudex-scrapper 022: FNV-1a of the id modulo 4,096). Read once per request for both the page and
// its metadata (React's `cache`).

export const LOOKUP_FILES = 4096;
// The processor's ids: eight characters of a SHA-256 in base64url.
const OFFER_ID = /^[A-Za-z0-9_-]{8}$/;

export type OfferRead =
  | {
      kind: "offer";
      offer: Offer;
      // Only the offer's own source and the degrees' names: all the card reads.
      sources: PileIndex["sources"];
      degrees: Catalogues["degrees"];
      similar: string;
    }
  | { kind: "gone"; gone: GoneOffer; similar: string }
  | { kind: "unknown" }
  | { kind: "failed" };

const EMPTY: OfferLookup = { v: 1, offers: {} };

export async function readOfferFrom(
  id: string,
  files = pileFilesOf(serverApi),
): Promise<OfferRead> {
  if (!OFFER_ID.test(id)) return { kind: "unknown" };
  try {
    const pile = await readPile(files);
    // A file no offer hashes to is not written.
    const lookup = await files
      .lookup(pile.version, bucketOf(id, LOOKUP_FILES))
      .catch((error: unknown) => {
        if (error instanceof PileRequestError && error.code === "no-such-file")
          return EMPTY;
        throw error;
      });
    const offer = Object.hasOwn(lookup.offers, id)
      ? lookup.offers[id]
      : undefined;
    if (offer) {
      const source = pile.index.sources[offer.s];
      return {
        kind: "offer",
        offer,
        sources: source ? { [offer.s]: source } : {},
        degrees: pile.catalogues.degrees,
        similar: similarHash(offer.f, offer.cc, pile.ids),
      };
    }
    const gone =
      lookup.gone && Object.hasOwn(lookup.gone, id)
        ? lookup.gone[id]
        : undefined;
    if (gone)
      return {
        kind: "gone",
        gone,
        similar: similarHash(gone.f, gone.cc, pile.ids),
      };
    return { kind: "unknown" };
  } catch {
    return { kind: "failed" };
  }
}

export const readOffer = cache((id: string) => readOfferFrom(id));
