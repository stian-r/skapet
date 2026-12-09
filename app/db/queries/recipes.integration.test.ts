import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db } from "~/db/client.server";
import { households, recipeIngredients } from "~/db/schema";
import { createTestUser } from "../../../test/factories";
import { createHouseholdWithMember } from "./households.server";
import {
  createRecipe,
  deleteRecipe,
  getRecipe,
  listIngredients,
  listRecipes,
  type RecipeInput,
  updateRecipe,
} from "./recipes.server";

async function newHousehold(name = "Hjemme") {
  const user = await createTestUser();
  const { householdId } = await createHouseholdWithMember({
    name,
    userId: user.id,
  });
  return householdId;
}

const taco: RecipeInput = {
  name: "Taco",
  servings: 4,
  instructions: "Stek kjøttdeigen.",
  lines: [
    {
      ingredient: { kind: "new", name: "Kjøttdeig", baseUnit: "g" },
      quantity: 400,
      unit: "g",
    },
    {
      ingredient: { kind: "new", name: "Rømme", baseUnit: "ml" },
      quantity: 300,
      unit: "dl",
    },
    {
      ingredient: { kind: "new", name: "Salt", baseUnit: "ml" },
      quantity: null,
      unit: "krm",
    },
  ],
};

describe("oppskrifter", () => {
  it("lagrer oppskrift med nye ingredienser i riktig rekkefølge", async () => {
    const householdId = await newHousehold();
    const id = await createRecipe(householdId, taco);

    const recipe = await getRecipe(householdId, id);
    expect(recipe).toMatchObject({
      name: "Taco",
      servings: 4,
      instructions: "Stek kjøttdeigen.",
    });
    expect(recipe?.lines).toEqual([
      expect.objectContaining({ name: "Kjøttdeig", quantity: 400, unit: "g" }),
      expect.objectContaining({ name: "Rømme", quantity: 300, unit: "dl" }),
      expect.objectContaining({ name: "Salt", quantity: null, unit: "krm" }),
    ]);
    expect((await listIngredients(householdId)).map((i) => i.name)).toEqual([
      "Kjøttdeig",
      "Rømme",
      "Salt",
    ]);
  });

  it("gjenbruker en ingrediens som allerede finnes, uansett store bokstaver", async () => {
    const householdId = await newHousehold();
    await createRecipe(householdId, taco);
    await createRecipe(householdId, {
      name: "Burger",
      servings: 2,
      instructions: null,
      lines: [
        {
          ingredient: { kind: "new", name: "kjøttdeig", baseUnit: "g" },
          quantity: 500,
          unit: "g",
        },
      ],
    });

    const names = (await listIngredients(householdId)).map((i) => i.name);
    expect(names.filter((n) => n.toLowerCase() === "kjøttdeig")).toHaveLength(
      1,
    );
  });

  it("lister oppskrifter med antall ingredienser", async () => {
    const householdId = await newHousehold();
    await createRecipe(householdId, taco);
    await createRecipe(householdId, {
      name: "Brødskive",
      servings: 1,
      instructions: null,
      lines: [],
    });

    expect(await listRecipes(householdId)).toEqual([
      expect.objectContaining({ name: "Brødskive", ingredientCount: 0 }),
      expect.objectContaining({ name: "Taco", ingredientCount: 3 }),
    ]);
  });

  it("oppdaterer oppskriften og erstatter linjene", async () => {
    const householdId = await newHousehold();
    const id = await createRecipe(householdId, taco);
    const [kjottdeig] = await listIngredients(householdId);

    const updated = await updateRecipe(householdId, id, {
      name: "Fredagstaco",
      servings: 6,
      instructions: null,
      lines: [
        {
          ingredient: { kind: "existing", id: kjottdeig?.id ?? "" },
          quantity: 600,
          unit: "kg",
        },
      ],
    });

    expect(updated).toBe(true);
    const recipe = await getRecipe(householdId, id);
    expect(recipe?.name).toBe("Fredagstaco");
    expect(recipe?.lines).toEqual([
      expect.objectContaining({ name: "Kjøttdeig", quantity: 600, unit: "kg" }),
    ]);
  });

  it("sletter oppskriften med linjene, men beholder ingrediensene", async () => {
    const householdId = await newHousehold();
    const id = await createRecipe(householdId, taco);

    expect(await deleteRecipe(householdId, id)).toBe(true);
    expect(await getRecipe(householdId, id)).toBeNull();
    expect(await db.select().from(recipeIngredients)).toEqual([]);
    expect(await listIngredients(householdId)).toHaveLength(3);
  });
});

describe("isolasjon mellom husstander", () => {
  it("en husstand kan ikke lese, endre eller slette en annens oppskrift", async () => {
    const mine = await newHousehold("Min");
    const theirs = await newHousehold("Deres");
    const id = await createRecipe(theirs, taco);

    expect(await getRecipe(mine, id)).toBeNull();
    expect(await listRecipes(mine)).toEqual([]);
    expect(await listIngredients(mine)).toEqual([]);
    expect(await updateRecipe(mine, id, { ...taco, lines: [] })).toBe(false);
    expect(await deleteRecipe(mine, id)).toBe(false);
    expect((await getRecipe(theirs, id))?.lines).toHaveLength(3);
  });

  it("databasen avviser en oppskrift som peker på en annen husstands ingrediens", async () => {
    const mine = await newHousehold("Min");
    const theirs = await newHousehold("Deres");
    await createRecipe(theirs, taco);
    const [foreign] = await listIngredients(theirs);

    await expect(
      createRecipe(mine, {
        name: "Lånt",
        servings: 1,
        instructions: null,
        lines: [
          {
            ingredient: { kind: "existing", id: foreign?.id ?? "" },
            quantity: 1,
            unit: "g",
          },
        ],
      }),
    ).rejects.toThrow();
    expect(await listRecipes(mine)).toEqual([]);
  });

  it("sletting av en husstand fjerner oppskrifter og ingredienser", async () => {
    const householdId = await newHousehold();
    await createRecipe(householdId, taco);

    await db.delete(households).where(eq(households.id, householdId));
    expect(await listRecipes(householdId)).toEqual([]);
    expect(await listIngredients(householdId)).toEqual([]);
  });
});
