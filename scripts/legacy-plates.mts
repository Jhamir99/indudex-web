// Writes src/features/plate/test-fixtures/legacy-plates.json: plates made and
// read by the legacy site's own code, which the plate's tests hold this
// repo's encoder and decoder to (003-plate T007).
//
//   node scripts/legacy-plates.mts <checkout of JustJans/indudex>
//
// Run by hand when the format or the catalogues change; the result is
// committed. Node runs the legacy's app/lib/codec.ts by stripping its types.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const legacyDir = process.argv[2];
if (!legacyDir) {
  console.error("usage: node scripts/legacy-plates.mts <legacy checkout>");
  process.exit(1);
}

const legacy = await import(
  pathToFileURL(resolve(legacyDir, "app/lib/codec.ts")).href
);
const commit = execFileSync("git", ["-C", legacyDir, "rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();

const catalogue = (name: string) =>
  JSON.parse(
    readFileSync(join(legacyDir, "catalogues", `${name}.json`), "utf8"),
  );
const ids = legacy.catalogueIds({
  families: catalogue("families"),
  countries: catalogue("countries"),
  languages: catalogue("languages"),
  degrees: catalogue("degrees"),
  vetoes: catalogue("vetoes"),
  occupations: catalogue("occupations"),
});

// The plates must be made with the catalogues this repo's tests use.
const fixturePath = "src/features/plate/test-fixtures/catalogue-ids.json";
const ours = JSON.parse(readFileSync(fixturePath, "utf8")).ids;
for (const name of Object.keys(ours)) {
  if (JSON.stringify(ours[name]) !== JSON.stringify(ids[name])) {
    console.error(`the legacy's ${name} differ from ${fixturePath}`);
    process.exit(1);
  }
}

const first = (list: string[]) => list[0];
const last = (list: string[]) => list[list.length - 1];

// Every field alone, at its first and last value and its limits.
const profiles: Record<string, unknown>[] = [
  {},
  { families: [first(ids.families)] },
  { families: [last(ids.families)] },
  { families: ids.families },
  { specialties: [first(ids.occupations)] },
  { specialties: [last(ids.occupations)] },
  { countries: [first(ids.countries)] },
  { countries: [last(ids.countries)] },
  { countries: [...ids.countries].reverse() },
  { languages: [first(ids.languages)] },
  { languages: [last(ids.languages)] },
  { languages: ids.languages },
  { degrees: [first(ids.degrees)] },
  { degrees: [last(ids.degrees)] },
  { vetoes: [first(ids.vetoes)] },
  { vetoes: [last(ids.vetoes)] },
  ...["any", "junior", "mid", "senior"].map((level) => ({ level })),
  ...[null, 1, 2, 3, 5, 7, 10, 15].map((maxYears) => ({ maxYears })),
  ...["none", "bachelor", "master", "phd"].map((highest) => ({ highest })),
  ...[0, 1, 3, 7, 30, 90].map((posted) => ({ posted })),
  ...[["onsite"], ["hybrid"], ["remote"], ["onsite", "hybrid", "remote"]].map(
    (modes) => ({ modes }),
  ),
  ...[1, 127, 128, 999].map((minPay) => ({ minPay })),
  { remote: true },
  { payStated: true },
  { noTemp: true },
  { roles: Array.from({ length: 8 }, (_, i) => `role ${i}`) },
  { roles: ["Ingénieur études — mécanique (H/F) et plus encore"] },
  { roles: ["responsable de producción"] },
  { roles: ["日本語のエンジニアリング職"] },
  { roles: ["🛠️ maintenance 🛠️ engineer 🛠️"] },
  { noWords: ["agency", "night shifts"] },
  ...[5, 10, 25, 50, 100].map((km) => ({
    place: { cc: "es", name: "Bilbao", lat: 43.2627, lon: -2.9253, km },
  })),
  {
    place: {
      cc: "pt",
      name: "Viana do Castelo",
      lat: 41.69,
      lon: -8.83,
      km: 10,
    },
  },
  { place: { cc: "is", name: "Ísafjörður", lat: 66.07, lon: -23.13 } },
  {
    place: {
      cc: "es",
      name: "Santa Cruz de Tenerife",
      lat: 28.46,
      lon: -16.25,
    },
  },
  { place: { cc: "pl", name: "Ł".repeat(40), lat: 51.76, lon: 19.46, km: 25 } },
  {
    countries: ["nl"],
    place: { cc: "es", name: "Bilbao", lat: 43.26, lon: -2.93 },
  },
  {
    families: ["2144", "3151"],
    specialties: ["2144.1.14", "2144.1.10"],
    countries: ["es", "nl", "no"],
    place: {
      cc: "es",
      name: "Bilbao, Basque Country",
      lat: 43.26271,
      lon: -2.92528,
      km: 50,
    },
    languages: ["en", "es"],
    degrees: ["naval", "mechanical"],
    level: "junior",
    maxYears: 3,
    highest: "master",
    remote: true,
    posted: 7,
    roles: ["mooring engineer", "naval architect"],
    vetoes: ["sales", "internships"],
    noWords: ["dredging"],
  },
  {
    families: ids.families,
    specialties: ids.occupations,
    countries: ids.countries,
    languages: ids.languages,
    degrees: ids.degrees,
    vetoes: ids.vetoes,
    roles: Array.from({ length: 20 }, (_, i) => `${"x".repeat(20)}${i}`),
    noWords: Array.from({ length: 20 }, (_, i) => `${"x".repeat(20)}${i}`),
    place: { cc: "es", name: "y".repeat(80), lat: 41.4, lon: 2.2, km: 50 },
    minPay: 999,
    noTemp: true,
  },
];

// And 200 at random, from a fixed seed so the file only changes when the
// format or the catalogues do.
let seed = 2026;
const random = () =>
  (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const pick = <T,>(list: readonly T[]): T =>
  list[Math.floor(random() * list.length)];
const some = <T,>(list: readonly T[], most: number): T[] =>
  Array.from({ length: Math.floor(random() * (most + 1)) }, () => pick(list));
const words = [
  "naval",
  "mooring engineer",
  "producción",
  "électricien",
  "PLC",
  "Schweißer",
];
for (let n = 0; n < 200; n++) {
  profiles.push({
    families: some(ids.families, 4),
    specialties: some(ids.occupations, 3),
    countries: some(ids.countries, 4),
    languages: some(ids.languages, 3),
    degrees: some(ids.degrees, 2),
    vetoes: some(ids.vetoes, 2),
    level: pick(["any", "junior", "mid", "senior"]),
    maxYears: pick([null, 1, 2, 3, 5, 7, 10, 15]),
    highest: pick(["none", "bachelor", "master", "phd"]),
    remote: random() < 0.5,
    posted: pick([0, 1, 3, 7, 30, 90]),
    modes: some(["onsite", "hybrid", "remote"], 3),
    minPay: pick([0, 0, 30, 45, 60, 128]),
    payStated: random() < 0.3,
    noTemp: random() < 0.3,
    roles: some(words, 3),
    noWords: some(words, 2),
    place:
      random() < 0.4
        ? {
            cc: pick(ids.countries),
            name: pick(["Bilbao", "Łódź", "Ísafjörður", "München"]),
            lat: Math.round((random() * 40 + 30) * 1000) / 1000,
            lon: Math.round((random() * 60 - 25) * 1000) / 1000,
            km: pick([5, 10, 25, 50, 100]),
          }
        : null,
  });
}

// The legacy's hand-written plates of versions 2 to 5 (its test/codec.test.mjs),
// as they sit in bookmarks: no profile, only what the legacy reads.
const oldPlates = [
  "AgMIAAAAAQAAAFoDAIEAAAADAAMKAhBtb29yaW5nIGVuZ2luZWVyD25hdmFsIGFyY2hpdGVjdAIBAAEIZHJlZGdpbmfxPQ",
  "AgQAAAAAAAAAAAAAAAAAAAAAAAAAWtg",
  "AwcIAAAAAAAAAAAAAAAAAAACAAMAAAAAAQZCaWxiYW8Q5v7bA7jg",
  "BEAIAAAAAAAIAAABAAAAAAACAAoAAAAAACipcQ",
  "BQAIAAAAAAAAAAAAGAGAgAAAAAEAAAAAAAAAfzM",
];

const made = profiles.map((profile) => {
  const plate = legacy.encodeProfile(profile, ids);
  return { profile, plate, reading: legacy.decodeProfile(plate, ids) };
});
const read = oldPlates.map((plate) => ({
  plate,
  reading: legacy.decodeProfile(plate, ids),
}));

const out = "src/features/plate/test-fixtures/legacy-plates.json";
writeFileSync(
  out,
  `${JSON.stringify(
    {
      about: `Plates made and read by the legacy's app/lib/codec.ts (JustJans/indudex@${commit}), written by scripts/legacy-plates.mts: "made" holds profiles with the plate the legacy wrote for each and the profile it reads back; "read" holds the legacy's hand-written plates of versions 2 to 5 with what it reads. Regenerate it with that script; never edit it by hand.`,
      made,
      read,
    },
    null,
    2,
  )}\n`,
);
console.log(
  `${out}: ${made.length} made, ${read.length} read (legacy ${commit.slice(0, 7)})`,
);
