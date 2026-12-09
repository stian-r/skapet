import { cleanIngredientName, ingredientKey } from "./ingredient";
import {
  type BaseUnit,
  baseUnitOf,
  isCompatible,
  parseQuantity,
  toBase,
  type Unit,
  unitsFor,
} from "./units";

export const MAX_INGREDIENT_NAME_LENGTH = 60;
export const MAX_SERVINGS = 50;

export type RecipeLineInput = {
  name: string;
  quantity: string;
  unit: Unit;
};

export type ExistingIngredient = {
  id: string;
  name: string;
  baseUnit: BaseUnit;
};

export type ResolvedIngredient =
  | { kind: "existing"; id: string }
  | { kind: "new"; name: string; baseUnit: BaseUnit };

export type ResolvedLine = {
  ingredient: ResolvedIngredient;
  /** Mengde i ingrediensens basisenhet, eller null når mengden er valgfri og tom. */
  quantity: number | null;
  unit: Unit;
};

export type ResolveResult =
  | { ok: true; lines: ResolvedLine[] }
  | { ok: false; errors: Record<number, string> };

/**
 * Gjør skjemalinjer om til linjer som kan lagres. Tomme linjer hoppes over.
 * Feil gis per linjenummer i input, så skjemaet kan vise dem på riktig rad.
 */
export function resolveRecipeLines(
  inputs: RecipeLineInput[],
  existing: ExistingIngredient[],
): ResolveResult {
  const byKey = new Map(existing.map((i) => [ingredientKey(i.name), i]));
  const seen = new Set<string>();
  const errors: Record<number, string> = {};
  const lines: ResolvedLine[] = [];

  inputs.forEach((input, index) => {
    const name = cleanIngredientName(input.name);
    if (name === "") return;

    if (name.length > MAX_INGREDIENT_NAME_LENGTH) {
      errors[index] = `Navnet kan ha maks ${MAX_INGREDIENT_NAME_LENGTH} tegn.`;
      return;
    }

    const key = ingredientKey(name);
    if (seen.has(key)) {
      errors[index] = `${name} står allerede i oppskriften.`;
      return;
    }
    seen.add(key);

    let quantity: number | null = null;
    if (input.quantity.trim() !== "") {
      const parsed = parseQuantity(input.quantity);
      if (parsed === null) {
        errors[index] = "Skriv mengden som et tall, f.eks. 2, 1,5 eller 1/2.";
        return;
      }
      quantity = toBase(parsed, input.unit);
    }

    const match = byKey.get(key);
    if (match) {
      if (!isCompatible(input.unit, match.baseUnit)) {
        errors[index] =
          `${match.name} måles i ${unitsFor(match.baseUnit).join(", ")}.`;
        return;
      }
      lines.push({
        ingredient: { kind: "existing", id: match.id },
        quantity,
        unit: input.unit,
      });
      return;
    }

    lines.push({
      ingredient: { kind: "new", name, baseUnit: baseUnitOf(input.unit) },
      quantity,
      unit: input.unit,
    });
  });

  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, lines };
}
