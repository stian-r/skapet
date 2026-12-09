import { and, asc, between, eq } from "drizzle-orm";
import { db } from "~/db/client.server";
import { mealPlanEntries, recipes } from "~/db/schema";
import type { IsoDate } from "~/domain/week";

const entryColumns = {
  date: mealPlanEntries.date,
  recipeId: mealPlanEntries.recipeId,
  recipeName: recipes.name,
  servings: mealPlanEntries.servings,
};

/** Middagene fra og med `from` til og med `to`, sortert på dato. */
export async function listMealPlan(
  householdId: string,
  from: IsoDate,
  to: IsoDate,
) {
  return db
    .select(entryColumns)
    .from(mealPlanEntries)
    .innerJoin(recipes, eq(recipes.id, mealPlanEntries.recipeId))
    .where(
      and(
        eq(mealPlanEntries.householdId, householdId),
        between(mealPlanEntries.date, from, to),
      ),
    )
    .orderBy(asc(mealPlanEntries.date));
}

export async function getMealPlanEntry(householdId: string, date: IsoDate) {
  const [entry] = await db
    .select(entryColumns)
    .from(mealPlanEntries)
    .innerJoin(recipes, eq(recipes.id, mealPlanEntries.recipeId))
    .where(
      and(
        eq(mealPlanEntries.householdId, householdId),
        eq(mealPlanEntries.date, date),
      ),
    );
  return entry ?? null;
}

/**
 * Setter middagen for en dag, med porsjoner fra oppskriften. Erstatter en
 * middag som allerede står der. False hvis oppskriften ikke finnes i husstanden.
 */
export async function setMealPlanRecipe(
  householdId: string,
  date: IsoDate,
  recipeId: string,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [recipe] = await tx
      .select({ servings: recipes.servings })
      .from(recipes)
      .where(
        and(eq(recipes.id, recipeId), eq(recipes.householdId, householdId)),
      );
    if (!recipe) return false;

    await tx
      .insert(mealPlanEntries)
      .values({ householdId, date, recipeId, servings: recipe.servings })
      .onConflictDoUpdate({
        target: [mealPlanEntries.householdId, mealPlanEntries.date],
        set: { recipeId, servings: recipe.servings, updatedAt: new Date() },
      });
    return true;
  });
}

/** False hvis det ikke står noen middag på dagen. */
export async function setMealPlanServings(
  householdId: string,
  date: IsoDate,
  servings: number,
): Promise<boolean> {
  const updated = await db
    .update(mealPlanEntries)
    .set({ servings })
    .where(
      and(
        eq(mealPlanEntries.householdId, householdId),
        eq(mealPlanEntries.date, date),
      ),
    )
    .returning({ id: mealPlanEntries.id });
  return updated.length > 0;
}

export async function removeMealPlanEntry(
  householdId: string,
  date: IsoDate,
): Promise<boolean> {
  const deleted = await db
    .delete(mealPlanEntries)
    .where(
      and(
        eq(mealPlanEntries.householdId, householdId),
        eq(mealPlanEntries.date, date),
      ),
    )
    .returning({ id: mealPlanEntries.id });
  return deleted.length > 0;
}
