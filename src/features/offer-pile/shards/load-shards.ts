import type { Offer, OffersPart } from "../pile/pile-files";

// Downloading the parts (FR-6; the legacy's loadShards in app/lib/shards.ts): eight at a time, over the one
// connection HTTP/2 keeps, merged by offer id because an offer with two families appears in two files.

export type ShardProgress = (
  done: number,
  total: number,
  soFar: () => Offer[],
) => void;

export async function loadShards(
  files: readonly string[],
  fetchPart: (path: string) => Promise<Pick<OffersPart, "offers">>,
  onProgress: ShardProgress = () => {},
): Promise<{ offers: Offer[]; failed: string[]; errors: unknown[] }> {
  const byId = new Map<string, Offer>();
  const failed: string[] = [];
  const errors: unknown[] = [];
  let done = 0;
  const one = async (file: string) => {
    try {
      const part = await fetchPart(file);
      for (const offer of part.offers) {
        const earlier = byId.get(offer.id);
        if (earlier)
          byId.set(offer.id, {
            ...earlier,
            f: [...new Set([...earlier.f, ...offer.f])],
          });
        else byId.set(offer.id, offer);
      }
    } catch (error) {
      failed.push(file);
      errors.push(error);
    }
    // What the page does with a first look never stops the download.
    try {
      onProgress(++done, files.length, () => [...byId.values()]);
    } catch (error) {
      console.error(error);
    }
  };
  const queue = [...files];
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let file = queue.shift(); file !== undefined; file = queue.shift())
        await one(file);
    }),
  );
  return { offers: [...byId.values()], failed, errors };
}
