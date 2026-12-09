// Enheter og mengder. Hver ingrediens har én basisenhet, og alle mengder lagres i den.
// En enhet kan bare brukes på en ingrediens hvis den kan regnes om til basisenheten.

export const BASE_UNITS = [
  "g",
  "ml",
  "stk",
  "boks",
  "pk",
  "fedd",
  "bunt",
] as const;
export type BaseUnit = (typeof BASE_UNITS)[number];

export const UNITS = [
  "g",
  "kg",
  "krm",
  "ts",
  "ss",
  "ml",
  "dl",
  "l",
  "stk",
  "boks",
  "pk",
  "fedd",
  "bunt",
] as const;
export type Unit = (typeof UNITS)[number];

export type UnitFamily = "weight" | "volume" | "count";

const definitions: Record<Unit, { base: BaseUnit; factor: number }> = {
  g: { base: "g", factor: 1 },
  kg: { base: "g", factor: 1000 },
  krm: { base: "ml", factor: 1 },
  ts: { base: "ml", factor: 5 },
  ss: { base: "ml", factor: 15 },
  ml: { base: "ml", factor: 1 },
  dl: { base: "ml", factor: 100 },
  l: { base: "ml", factor: 1000 },
  stk: { base: "stk", factor: 1 },
  boks: { base: "boks", factor: 1 },
  pk: { base: "pk", factor: 1 },
  fedd: { base: "fedd", factor: 1 },
  bunt: { base: "bunt", factor: 1 },
};

export function isUnit(value: unknown): value is Unit {
  return (
    typeof value === "string" && (UNITS as readonly string[]).includes(value)
  );
}

export function baseUnitOf(unit: Unit): BaseUnit {
  return definitions[unit].base;
}

export function unitFamily(base: BaseUnit): UnitFamily {
  if (base === "g") return "weight";
  if (base === "ml") return "volume";
  return "count";
}

/** Enhetene som kan brukes på en ingrediens med denne basisenheten. */
export function unitsFor(base: BaseUnit): Unit[] {
  return UNITS.filter((u) => definitions[u].base === base);
}

/** Enheten skjemaet foreslår for en ingrediens, f.eks. dl for væsker. */
export function defaultUnitFor(base: BaseUnit): Unit {
  return base === "ml" ? "dl" : base;
}

export function isCompatible(unit: Unit, base: BaseUnit): boolean {
  return definitions[unit].base === base;
}

/** Avrunder til tre desimaler, samme presisjon som databasen lagrer. */
export function roundAmount(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function toBase(quantity: number, unit: Unit): number {
  return roundAmount(quantity * definitions[unit].factor);
}

export function fromBase(amount: number, unit: Unit): number {
  return amount / definitions[unit].factor;
}

/**
 * Velger en lesbar enhet for en mengde i basisenhet, f.eks. 1500 g → kg og
 * 250 ml → dl. Brukes når mengder fra flere oppskrifter er lagt sammen.
 */
export function bestUnit(amount: number, base: BaseUnit): Unit {
  if (base === "g") return amount >= 1000 ? "kg" : "g";
  if (base === "ml") {
    if (amount >= 1000) return "l";
    if (amount >= 100) return "dl";
    return "ml";
  }
  return base;
}

const numberFormat = new Intl.NumberFormat("nb-NO", {
  maximumFractionDigits: 2,
});

/** Formaterer en mengde i basisenhet, vist i `unit`, f.eks. "1,5 dl". */
export function formatAmount(amount: number, unit: Unit): string {
  return `${numberFormat.format(fromBase(amount, unit))} ${unit}`;
}

/** Formaterer et tall for redigering i et tekstfelt, f.eks. 1.5 → "1,5". */
export function formatQuantityInput(quantity: number): string {
  return numberFormat.format(quantity).replace(/\s/g, "");
}

const vulgarFractions: Record<string, number> = {
  "½": 0.5,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
  "¼": 0.25,
  "¾": 0.75,
};

/**
 * Tolker en mengde skrevet av en person: "2", "1,5", "1.5", "1/2", "1 1/2", "½" og
 * "1½". Gir null for tom eller ugyldig tekst, og for null eller negative tall.
 */
export function parseQuantity(text: string): number | null {
  let s = text.trim();
  if (s === "") return null;

  let whole = 0;
  const last = s.at(-1) ?? "";
  if (last in vulgarFractions) {
    whole += vulgarFractions[last] ?? 0;
    s = s.slice(0, -1).trim();
    if (s === "") return whole;
  }

  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(s);
  const fraction = /^(\d+)\/(\d+)$/.exec(s);
  const decimal = /^\d+(?:[.,]\d+)?$/.exec(s);

  let value: number;
  if (mixed) {
    value = Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  } else if (fraction) {
    value = Number(fraction[1]) / Number(fraction[2]);
  } else if (decimal) {
    value = Number(s.replace(",", "."));
  } else {
    return null;
  }

  value += whole;
  return Number.isFinite(value) && value > 0 ? value : null;
}
