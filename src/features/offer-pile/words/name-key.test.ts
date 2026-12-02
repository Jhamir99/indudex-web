import { describe, expect, it } from "vitest";
import { companyKey } from "./company-key";
import { nameKey, nameKeys, namesAny } from "./name-key";

describe("names compared (the legacy's name-key and company-key)", () => {
  it("fold letters no accent-stripping takes apart", () => {
    expect(nameKey("Tromsø")).toBe("tromso");
    expect(nameKey("Weiß-Straße")).toBe("weiss strasse");
    expect(nameKey("Saint-Étienne")).toBe("saint etienne");
    expect(nameKeys("München")).toEqual(["munchen", "muenchen"]);
    expect(nameKeys("Vigo")).toEqual(["vigo"]);
  });

  it("find a name whole, not as a piece of a hyphenated one", () => {
    expect(namesAny("Jobs in Baden-Württemberg", ["baden"])).toBe(false);
    expect(namesAny("Ingenieur Baden, Aargau", ["baden"])).toBe(true);
    expect(namesAny("Saint-Étienne", ["saint etienne"])).toBe(true);
  });

  it("key an employer without its legal form at the end", () => {
    expect(companyKey("Müller GmbH & Co. KG")).toBe("muller");
    expect(companyKey("SAS Institute")).toBe("sas institute");
    expect(companyKey("ООО Мегафон")).toBe("мегафон");
    expect(companyKey("Construcciones S.A.U.")).toBe("construcciones");
  });
});
