import { describe, expect, it } from "vitest";
import {
  baseUnitOf,
  bestUnit,
  defaultUnitFor,
  formatAmount,
  formatQuantityInput,
  fromBase,
  isCompatible,
  isUnit,
  parseQuantity,
  toBase,
  unitFamily,
  unitsFor,
} from "./units";

describe("omregning", () => {
  it.each([
    [1.5, "kg", 1500],
    [2, "dl", 200],
    [1, "ss", 15],
    [2, "ts", 10],
    [1, "krm", 1],
    [0.75, "l", 750],
    [3, "fedd", 3],
  ] as const)("%s %s blir %s i basisenhet", (quantity, unit, expected) => {
    expect(toBase(quantity, unit)).toBe(expected);
  });

  it("regner tilbake fra basisenhet", () => {
    expect(fromBase(30, "ss")).toBe(2);
    expect(fromBase(250, "dl")).toBe(2.5);
  });

  it("avrunder til tre desimaler", () => {
    expect(toBase(1 / 3, "dl")).toBe(33.333);
  });
});

describe("kompatibilitet", () => {
  it("godtar enheter i samme familie", () => {
    expect(isCompatible("dl", "ml")).toBe(true);
    expect(isCompatible("kg", "g")).toBe(true);
  });

  it("avviser enheter fra andre familier og andre telleenheter", () => {
    expect(isCompatible("dl", "g")).toBe(false);
    expect(isCompatible("stk", "boks")).toBe(false);
  });

  it("lister enhetene som passer til en basisenhet", () => {
    expect(unitsFor("g")).toEqual(["g", "kg"]);
    expect(unitsFor("ml")).toEqual(["krm", "ts", "ss", "ml", "dl", "l"]);
    expect(unitsFor("fedd")).toEqual(["fedd"]);
  });

  it("foreslår dl for væsker og basisenheten ellers", () => {
    expect(defaultUnitFor("ml")).toBe("dl");
    expect(defaultUnitFor("g")).toBe("g");
    expect(defaultUnitFor("fedd")).toBe("fedd");
  });

  it("finner basisenhet og familie", () => {
    expect(baseUnitOf("ss")).toBe("ml");
    expect(unitFamily("g")).toBe("weight");
    expect(unitFamily("ml")).toBe("volume");
    expect(unitFamily("boks")).toBe("count");
  });

  it("kjenner igjen gyldige enheter", () => {
    expect(isUnit("dl")).toBe(true);
    expect(isUnit("kopp")).toBe(false);
    expect(isUnit(undefined)).toBe(false);
  });
});

describe("visning", () => {
  it.each([
    [400, "g", "g"],
    [1000, "g", "kg"],
    [50, "ml", "ml"],
    [250, "ml", "dl"],
    [1500, "ml", "l"],
    [3, "stk", "stk"],
  ] as const)("%s %s vises i %s", (amount, base, expected) => {
    expect(bestUnit(amount, base)).toBe(expected);
  });

  it("formaterer med norsk desimalkomma", () => {
    expect(formatAmount(1500, "kg")).toBe("1,5 kg");
    expect(formatAmount(30, "ss")).toBe("2 ss");
    expect(formatAmount(33.333, "dl")).toBe("0,33 dl");
  });

  it("formaterer tall for redigering uten tusenskille", () => {
    expect(formatQuantityInput(1.5)).toBe("1,5");
    expect(formatQuantityInput(1200)).toBe("1200");
  });
});

describe("parseQuantity", () => {
  it.each([
    ["2", 2],
    ["1,5", 1.5],
    ["1.5", 1.5],
    [" 3 ", 3],
    ["1/2", 0.5],
    ["1 1/2", 1.5],
    ["½", 0.5],
    ["1½", 1.5],
    ["2 ¼", 2.25],
  ])("tolker %j som %s", (text, expected) => {
    expect(parseQuantity(text)).toBe(expected);
  });

  it.each(["", "  ", "abc", "0", "-1", "1/0", "1,2,3", "2 kg"])(
    "avviser %j",
    (text) => {
      expect(parseQuantity(text)).toBeNull();
    },
  );
});
