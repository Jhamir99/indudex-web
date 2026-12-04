import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Catalogues } from "@/features/offer-pile";
import { type FamilyTitles, readCv } from "./read-cv";

// The legacy's test/cv.test.mjs, on its two CVs written the way people write them, then the spec's cases; over the
// real titles (test-fixtures/) and 004's real degrees and languages catalogues (read from disk: a test may not import
// another feature's files).

const read = <Data>(path: string) =>
  JSON.parse(readFileSync(join(process.cwd(), path), "utf8")) as Data;
const catalogues = {
  degrees: read<Catalogues["degrees"]>(
    "src/features/offer-pile/test-fixtures/catalogues/degrees.json",
  ),
  languages: read<Catalogues["languages"]>(
    "src/features/offer-pile/test-fixtures/catalogues/languages.json",
  ),
  titles: read<FamilyTitles>(
    "src/features/cv-reader/test-fixtures/family-titles.json",
  ),
};

const english = `Jane Doe
Naval architect with 2 years in offshore mooring design.
EXPERIENCE
Mooring Engineer, Acme Offshore, 2024-2026
Naval Architect (graduate), Shipyard BV, 2023-2024
EDUCATION
MSc Naval Architecture and Marine Engineering, Delft University of Technology, 2023
BSc Mechanical Engineering, University of Cadiz, 2021
LANGUAGES
Spanish (native), English (C1), Dutch (A2)
SKILLS
OrcaFlex, AutoCAD, Python`;

const spanish = `Perfil
Ingeniero industrial junior, especialidad mecánica.
Experiencia
Ingeniero de mantenimiento industrial, Fábrica S.A., 2025
Delineante proyectista, Estudio Técnico, 2023-2024
Formación
Grado en Ingeniería Mecánica, Universidad de Sevilla, 2023
Idiomas
Español nativo. Inglés nivel B2. Francés básico.`;

describe("the legacy's two CVs", () => {
  it("reads the English one: two degrees, two languages, the naval architect a mechanical engineer", () => {
    const found = readCv(english, catalogues);
    expect(found.degrees.toSorted()).toEqual(["mechanical", "naval"]);
    expect(found.languages.toSorted()).toEqual(["en", "es"]);
    // ISCO files the naval architect under mechanical engineers.
    expect(found.families[0]).toBe("2144");
    // A naval architect does not make the CV an architect's.
    expect(found.families).not.toContain("2161");
    expect(found.roles).toContain("naval architect");
    expect(found.roles).not.toContain("architect");
  });

  it("reads the Spanish one: a grado, the working languages, the name before the alternative", () => {
    const found = readCv(spanish, catalogues);
    expect(found.degrees).toEqual(["mechanical"]);
    // "básico" does not count.
    expect(found.languages.toSorted()).toEqual(["en", "es"]);
    expect(found.families).toEqual(expect.arrayContaining(["2141", "3118"]));
    // "ingeniero industrial" names industrial engineers and is only an alternative title for a mechanical technician.
    expect(found.families).not.toContain("3115");
    expect(found.roles).toEqual(
      expect.arrayContaining(["ingeniero industrial", "delineante"]),
    );
  });

  it("finds nothing in nothing, and no occupations without the titles", () => {
    expect(readCv("", catalogues)).toEqual({
      degrees: [],
      languages: [],
      families: [],
      roles: [],
    });
    expect(readCv(english, { ...catalogues, titles: null }).families).toEqual(
      [],
    );
  });
});

describe("occupations (spec FR-5)", () => {
  it("puts the most named family first", () => {
    const found = readCv(
      [
        "Electrical engineer, Iberdrola, 2024-2026",
        "Electrical engineer, Endesa, 2022-2024",
        "Electrical engineer, Naturgy, 2020-2022",
        "Maintenance technician, Seat, 2018-2020",
      ].join("\n"),
      catalogues,
    );
    expect(found.families[0]).toBe("2151");
    expect(found.families.length).toBeGreaterThan(1);
  });

  it("ticks four families at most", () => {
    const found = readCv(
      [
        "Electrical engineer",
        "Civil engineer",
        "Chemical engineer",
        "Mechanical engineer",
        "Industrial engineer",
        "Mining engineer",
      ].join("\n"),
      catalogues,
    );
    expect(found.families).toHaveLength(4);
  });
});

describe("degrees (spec FR-6)", () => {
  it("ticks a degree family by its degree line, not the catch-all", () => {
    expect(
      readCv("Grado en Ingeniería Eléctrica, Universidad de Oviedo", catalogues)
        .degrees,
    ).toEqual(["electrical"]);
  });

  it("does not tick a family's word without a degree word", () => {
    expect(
      readCv("Electrical installations for offices", catalogues).degrees,
    ).toEqual([]);
  });
});

describe("languages (spec FR-7)", () => {
  it("reads each statement of a line on its own", () => {
    expect(
      readCv(
        "Spanish (native), English (C1), Dutch (A2)",
        catalogues,
      ).languages.toSorted(),
    ).toEqual(["en", "es"]);
  });

  it("takes no language named far from a heading and without a level", () => {
    const text = [
      "Languages",
      "German (fluent)",
      ...Array.from({ length: 10 }, (_, i) => `Project ${i + 1}`),
      "Worked with French suppliers",
    ].join("\n");
    expect(readCv(text, catalogues).languages).toEqual(["de"]);
  });
});
