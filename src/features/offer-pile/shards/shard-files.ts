import type { PileIndex } from "../pile/pile-files";

// Which parts of the pile a search needs (FR-5; the legacy's shardFiles in app/lib/shards.ts): one file per family and
// country named (plus the remote part when remote is fine; the offers whose country is unknown only when no country
// was chosen), and the newest of the pile when nothing narrows it.

export type ShardScope = {
  families: readonly string[];
  countries: readonly string[];
  remote?: boolean;
  onlyRemote?: boolean;
};

type ShardIndex = {
  families: {
    [family: string]: Pick<PileIndex["families"][string], "countries"> & {
      optional?: true;
    };
  };
  latest?: { files?: string[]; optional?: { files?: string[] } };
};

// words: whether words were typed. A search with words reaches the optional occupations (the skilled trades) too;
// browsing without words leaves them out unless `optional` brings them always (the legacy brought them always:
// SHOW_TRADES).
export function shardFiles(
  index: ShardIndex,
  scope: ShardScope,
  {
    words = false,
    optional = words,
  }: { words?: boolean; optional?: boolean } = {},
): string[] {
  // Nothing named, nothing to narrow by: the newest of the pile, not the whole of it. Remote chosen alone is a place
  // too: the remote part of every family.
  if (
    !scope.families.length &&
    !scope.countries.length &&
    !scope.onlyRemote &&
    index.latest?.files?.length
  )
    return [
      ...index.latest.files,
      ...(optional ? (index.latest.optional?.files ?? []) : []),
    ];
  const families = scope.families.length
    ? scope.families
    : Object.keys(index.families).filter(
        (family) => optional || !index.families[family]?.optional,
      );
  const wanted = new Set([...scope.countries, ...(scope.remote ? ["xx"] : [])]);
  const files: string[] = [];
  for (const family of families) {
    const countries = index.families[family]?.countries ?? {};
    for (const [cc, entry] of Object.entries(countries)) {
      if ((scope.countries.length || scope.onlyRemote) && !wanted.has(cc))
        continue;
      files.push(...entry.files);
    }
  }
  return [...new Set(files)];
}
