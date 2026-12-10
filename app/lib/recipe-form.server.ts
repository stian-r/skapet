import { z } from "zod";
import type { RecipeInput } from "~/db/queries/recipes.server";
import {
  type ExistingIngredient,
  MAX_SERVINGS,
  type RecipeLineInput,
  resolveRecipeLines,
} from "~/domain/recipe";
import { isUnit } from "~/domain/units";
import type { FieldErrors } from "~/lib/form";

export const MAX_RECIPE_LINES = 50;

export type RecipeFormValues = {
  name: string;
  servings: string;
  instructions: string;
  lines: { name: string; quantity: string; unit: string }[];
};

export type RecipeFormResult =
  | { ok: true; input: RecipeInput }
  | { ok: false; errors: FieldErrors; values: RecipeFormValues };

const headerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Gi oppskriften et navn.")
    .max(100, "Navnet kan ha maks 100 tegn."),
  servings: z.coerce
    .number({ error: "Skriv antall porsjoner." })
    .int("Skriv et helt antall porsjoner.")
    .min(1, "Minst 1 porsjon.")
    .max(MAX_SERVINGS, `Maks ${MAX_SERVINGS} porsjoner.`),
  instructions: z
    .string()
    .trim()
    .max(5000, "Fremgangsmåten kan ha maks 5000 tegn.")
    .transform((s) => (s === "" ? null : s)),
});

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function texts(formData: FormData, key: string): string[] {
  return formData.getAll(key).map((v) => (typeof v === "string" ? v : ""));
}

/**
 * Tolker oppskriftsskjemaet. Ingredienslinjene sendes som parallelle lister
 * (lineName, lineQuantity, lineUnit), og feil for en linje får nøkkelen `line.<i>`.
 */
export function parseRecipeForm(
  formData: FormData,
  existing: ExistingIngredient[],
): RecipeFormResult {
  const names = texts(formData, "lineName");
  const quantities = texts(formData, "lineQuantity");
  const units = texts(formData, "lineUnit");

  const values: RecipeFormValues = {
    name: text(formData, "name"),
    servings: text(formData, "servings"),
    instructions: text(formData, "instructions"),
    lines: names.map((name, i) => ({
      name,
      quantity: quantities[i] ?? "",
      unit: units[i] ?? "",
    })),
  };

  const errors: FieldErrors = {};

  const header = headerSchema.safeParse(values);
  if (!header.success) {
    for (const issue of header.error.issues) {
      errors[String(issue.path[0])] ??= issue.message;
    }
  }

  if (values.lines.length > MAX_RECIPE_LINES) {
    errors.lines = `En oppskrift kan ha maks ${MAX_RECIPE_LINES} ingredienser.`;
  }

  const lineInputs: RecipeLineInput[] = [];
  values.lines.forEach((line, i) => {
    if (!isUnit(line.unit)) {
      if (line.name.trim() !== "") errors[`line.${i}`] = "Velg en enhet.";
      // Plassholder, så indeksene fortsatt stemmer med skjemaet.
      lineInputs.push({ name: "", quantity: "", unit: "g" });
      return;
    }
    lineInputs.push({
      name: line.name,
      quantity: line.quantity,
      unit: line.unit,
    });
  });

  const resolved = resolveRecipeLines(lineInputs, existing);
  if (!resolved.ok) {
    for (const [i, message] of Object.entries(resolved.errors)) {
      errors[`line.${i}`] ??= message;
    }
  }

  if (!header.success || !resolved.ok || Object.keys(errors).length > 0) {
    return { ok: false, errors, values };
  }

  return {
    ok: true,
    input: { ...header.data, lines: resolved.lines },
  };
}
