import { and, asc, count, eq, inArray, sql } from "drizzle-orm";
import { db } from "~/db/client.server";
import { ingredients, recipeIngredients, recipes } from "~/db/schema";
import { ingredientKey } from "~/domain/ingredient";
import type { ExistingIngredient, ResolvedLine } from "~/domain/recipe";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type RecipeInput = {
  name: string;
  servings: number;
  instructions: string | null;
  lines: ResolvedLine[];
};

export async function listIngredients(
  householdId: string,
): Promise<ExistingIngredient[]> {
  return db
    .select({
      id: ingredients.id,
      name: ingredients.name,
      baseUnit: ingredients.baseUnit,
    })
    .from(ingredients)
    .where(eq(ingredients.householdId, householdId))
    .orderBy(asc(sql`lower(${ingredients.name})`));
}

export async function listRecipes(householdId: string) {
  return db
    .select({
      id: recipes.id,
      name: recipes.name,
      servings: recipes.servings,
      ingredientCount: count(recipeIngredients.id),
    })
    .from(recipes)
    .leftJoin(recipeIngredients, eq(recipeIngredients.recipeId, recipes.id))
    .where(eq(recipes.householdId, householdId))
    .groupBy(recipes.id)
    .orderBy(asc(sql`lower(${recipes.name})`));
}

export async function getRecipe(householdId: string, recipeId: string) {
  const [recipe] = await db
    .select({
      id: recipes.id,
      name: recipes.name,
      servings: recipes.servings,
      instructions: recipes.instructions,
    })
    .from(recipes)
    .where(and(eq(recipes.id, recipeId), eq(recipes.householdId, householdId)));
  if (!recipe) return null;

  const lines = await db
    .select({
      ingredientId: ingredients.id,
      name: ingredients.name,
      baseUnit: ingredients.baseUnit,
      quantity: recipeIngredients.quantity,
      unit: recipeIngredients.unit,
    })
    .from(recipeIngredients)
    .innerJoin(ingredients, eq(ingredients.id, recipeIngredients.ingredientId))
    .where(
      and(
        eq(recipeIngredients.recipeId, recipeId),
        eq(recipeIngredients.householdId, householdId),
      ),
    )
    .orderBy(asc(recipeIngredients.position));

  return { ...recipe, lines };
}

export async function createRecipe(
  householdId: string,
  input: RecipeInput,
): Promise<string> {
  return db.transaction(async (tx) => {
    const [recipe] = await tx
      .insert(recipes)
      .values({
        householdId,
        name: input.name,
        servings: input.servings,
        instructions: input.instructions,
      })
      .returning({ id: recipes.id });
    if (!recipe) throw new Error("Klarte ikke å lagre oppskriften");
    await insertLines(tx, householdId, recipe.id, input.lines);
    return recipe.id;
  });
}

/** Oppdaterer oppskriften og erstatter alle linjene. False hvis den ikke finnes. */
export async function updateRecipe(
  householdId: string,
  recipeId: string,
  input: RecipeInput,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(recipes)
      .set({
        name: input.name,
        servings: input.servings,
        instructions: input.instructions,
      })
      .where(
        and(eq(recipes.id, recipeId), eq(recipes.householdId, householdId)),
      )
      .returning({ id: recipes.id });
    if (!updated) return false;

    await tx
      .delete(recipeIngredients)
      .where(
        and(
          eq(recipeIngredients.recipeId, recipeId),
          eq(recipeIngredients.householdId, householdId),
        ),
      );
    await insertLines(tx, householdId, recipeId, input.lines);
    return true;
  });
}

export async function deleteRecipe(
  householdId: string,
  recipeId: string,
): Promise<boolean> {
  const deleted = await db
    .delete(recipes)
    .where(and(eq(recipes.id, recipeId), eq(recipes.householdId, householdId)))
    .returning({ id: recipes.id });
  return deleted.length > 0;
}

async function insertLines(
  tx: Tx,
  householdId: string,
  recipeId: string,
  lines: ResolvedLine[],
) {
  if (lines.length === 0) return;
  const withIds = await ensureIngredients(tx, householdId, lines);
  await tx.insert(recipeIngredients).values(
    withIds.map((line, position) => ({
      householdId,
      recipeId,
      ingredientId: line.ingredientId,
      quantity: line.quantity,
      unit: line.unit,
      position,
    })),
  );
}

/**
 * Gir ingrediens-id for hver linje, og oppretter nye ingredienser. Finnes navnet
 * allerede (f.eks. fordi noen andre i husstanden nettopp lagde det), brukes det.
 */
async function ensureIngredients(
  tx: Tx,
  householdId: string,
  lines: ResolvedLine[],
): Promise<(ResolvedLine & { ingredientId: string })[]> {
  const newOnes = lines.flatMap((l) =>
    l.ingredient.kind === "new" ? [l.ingredient] : [],
  );

  const byKey = new Map<string, { id: string; baseUnit: string }>();
  if (newOnes.length > 0) {
    await tx
      .insert(ingredients)
      .values(
        newOnes.map((i) => ({
          householdId,
          name: i.name,
          baseUnit: i.baseUnit,
        })),
      )
      .onConflictDoNothing();

    const rows = await tx
      .select({
        id: ingredients.id,
        name: ingredients.name,
        baseUnit: ingredients.baseUnit,
      })
      .from(ingredients)
      .where(
        and(
          eq(ingredients.householdId, householdId),
          inArray(
            sql`lower(${ingredients.name})`,
            newOnes.map((i) => i.name.toLowerCase()),
          ),
        ),
      );
    for (const row of rows) byKey.set(ingredientKey(row.name), row);
  }

  return lines.map((line) => {
    if (line.ingredient.kind === "existing") {
      return { ...line, ingredientId: line.ingredient.id };
    }
    const found = byKey.get(ingredientKey(line.ingredient.name));
    if (!found) {
      throw new Error(`Fant ikke ingrediensen ${line.ingredient.name}`);
    }
    // Noen andre lagde samme ingrediens med en annen basisenhet i mellomtiden.
    if (found.baseUnit !== line.ingredient.baseUnit) {
      throw new Error(
        `${line.ingredient.name} finnes allerede med en annen enhet. Prøv igjen.`,
      );
    }
    return { ...line, ingredientId: found.id };
  });
}
