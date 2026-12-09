import { describe, expect, it } from "vitest";
import { db } from "~/db/client.server";
import { mealPlanEntries } from "~/db/schema";
import { createTestUser } from "../../../test/factories";
import { createHouseholdWithMember } from "./households.server";
import {
  getMealPlanEntry,
  listMealPlan,
  removeMealPlanEntry,
  setMealPlanRecipe,
  setMealPlanServings,
} from "./meal-plan.server";
import { createRecipe, deleteRecipe } from "./recipes.server";

async function newHousehold(name = "Hjemme") {
  const user = await createTestUser();
  const { householdId } = await createHouseholdWithMember({
    name,
    userId: user.id,
  });
  return householdId;
}

function recipe(householdId: string, name: string, servings = 4) {
  return createRecipe(householdId, {
    name,
    servings,
    instructions: null,
    lines: [],
  });
}

describe("ukeplan", () => {
  it("setter middag med porsjoner fra oppskriften", async () => {
    const householdId = await newHousehold();
    const taco = await recipe(householdId, "Taco", 4);

    expect(await setMealPlanRecipe(householdId, "2026-12-09", taco)).toBe(true);
    expect(await getMealPlanEntry(householdId, "2026-12-09")).toEqual({
      date: "2026-12-09",
      recipeId: taco,
      recipeName: "Taco",
      servings: 4,
    });
  });

  it("bytter middag på samme dag i stedet for å legge til en ny", async () => {
    const householdId = await newHousehold();
    const taco = await recipe(householdId, "Taco", 4);
    const suppe = await recipe(householdId, "Suppe", 2);

    await setMealPlanRecipe(householdId, "2026-12-09", taco);
    await setMealPlanServings(householdId, "2026-12-09", 6);
    await setMealPlanRecipe(householdId, "2026-12-09", suppe);

    const week = await listMealPlan(householdId, "2026-12-07", "2026-12-13");
    expect(week).toEqual([
      {
        date: "2026-12-09",
        recipeId: suppe,
        recipeName: "Suppe",
        servings: 2,
      },
    ]);
  });

  it("lister bare dagene i perioden, sortert på dato", async () => {
    const householdId = await newHousehold();
    const taco = await recipe(householdId, "Taco");
    for (const date of [
      "2026-12-13",
      "2026-12-06",
      "2026-12-07",
      "2026-12-14",
    ]) {
      await setMealPlanRecipe(householdId, date, taco);
    }

    const week = await listMealPlan(householdId, "2026-12-07", "2026-12-13");
    expect(week.map((e) => e.date)).toEqual(["2026-12-07", "2026-12-13"]);
  });

  it("justerer porsjoner og fjerner middag", async () => {
    const householdId = await newHousehold();
    const taco = await recipe(householdId, "Taco");
    await setMealPlanRecipe(householdId, "2026-12-09", taco);

    expect(await setMealPlanServings(householdId, "2026-12-09", 2)).toBe(true);
    expect((await getMealPlanEntry(householdId, "2026-12-09"))?.servings).toBe(
      2,
    );
    expect(await setMealPlanServings(householdId, "2026-12-10", 2)).toBe(false);

    expect(await removeMealPlanEntry(householdId, "2026-12-09")).toBe(true);
    expect(await getMealPlanEntry(householdId, "2026-12-09")).toBeNull();
    expect(await removeMealPlanEntry(householdId, "2026-12-09")).toBe(false);
  });

  it("fjerner middagen fra planen når oppskriften slettes", async () => {
    const householdId = await newHousehold();
    const taco = await recipe(householdId, "Taco");
    await setMealPlanRecipe(householdId, "2026-12-09", taco);

    await deleteRecipe(householdId, taco);
    expect(await getMealPlanEntry(householdId, "2026-12-09")).toBeNull();
  });

  it("holder husstandene adskilt", async () => {
    const ours = await newHousehold("Vår");
    const theirs = await newHousehold("Deres");
    const ourTaco = await recipe(ours, "Taco");
    const theirTaco = await recipe(theirs, "Taco");
    await setMealPlanRecipe(theirs, "2026-12-09", theirTaco);

    // Vi ser ikke deres plan og kan ikke endre den.
    expect(await listMealPlan(ours, "2026-12-07", "2026-12-13")).toEqual([]);
    expect(await getMealPlanEntry(ours, "2026-12-09")).toBeNull();
    expect(await setMealPlanServings(ours, "2026-12-09", 1)).toBe(false);
    expect(await removeMealPlanEntry(ours, "2026-12-09")).toBe(false);

    // Vi kan ikke planlegge med deres oppskrift.
    expect(await setMealPlanRecipe(ours, "2026-12-09", theirTaco)).toBe(false);

    // Samme dato er ledig for oss.
    expect(await setMealPlanRecipe(ours, "2026-12-09", ourTaco)).toBe(true);
    expect((await getMealPlanEntry(theirs, "2026-12-09"))?.recipeId).toBe(
      theirTaco,
    );
  });

  it("databasen avviser en oppskrift fra en annen husstand", async () => {
    const ours = await newHousehold("Vår");
    const theirs = await newHousehold("Deres");
    const theirTaco = await recipe(theirs, "Taco");

    await expect(
      db.insert(mealPlanEntries).values({
        householdId: ours,
        date: "2026-12-09",
        recipeId: theirTaco,
        servings: 4,
      }),
    ).rejects.toThrow();
  });
});
