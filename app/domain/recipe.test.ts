import { describe, expect, it } from "vitest";
import { type ExistingIngredient, resolveRecipeLines } from "./recipe";

const existing: ExistingIngredient[] = [
  { id: "hvitlok", name: "Hvitløk", baseUnit: "fedd" },
  { id: "melk", name: "Melk", baseUnit: "ml" },
];

describe("resolveRecipeLines", () => {
  it("bruker eksisterende ingredienser uavhengig av store bokstaver", () => {
    expect(
      resolveRecipeLines(
        [
          { name: "hvitløk", quantity: "2", unit: "fedd" },
          { name: " MELK ", quantity: "1,5", unit: "dl" },
        ],
        existing,
      ),
    ).toEqual({
      ok: true,
      lines: [
        {
          ingredient: { kind: "existing", id: "hvitlok" },
          quantity: 2,
          unit: "fedd",
        },
        {
          ingredient: { kind: "existing", id: "melk" },
          quantity: 150,
          unit: "dl",
        },
      ],
    });
  });

  it("lager nye ingredienser med basisenheten til valgt enhet", () => {
    expect(
      resolveRecipeLines(
        [{ name: "Kjøttdeig", quantity: "0,4", unit: "kg" }],
        [],
      ),
    ).toEqual({
      ok: true,
      lines: [
        {
          ingredient: { kind: "new", name: "Kjøttdeig", baseUnit: "g" },
          quantity: 400,
          unit: "kg",
        },
      ],
    });
  });

  it("tillater tom mengde og hopper over tomme linjer", () => {
    const result = resolveRecipeLines(
      [
        { name: "", quantity: "", unit: "g" },
        { name: "Salt", quantity: "", unit: "krm" },
      ],
      [],
    );
    expect(result).toEqual({
      ok: true,
      lines: [
        {
          ingredient: { kind: "new", name: "Salt", baseUnit: "ml" },
          quantity: null,
          unit: "krm",
        },
      ],
    });
  });

  it("gir feil per linje", () => {
    expect(
      resolveRecipeLines(
        [
          { name: "Hvitløk", quantity: "2", unit: "stk" },
          { name: "Løk", quantity: "mye", unit: "stk" },
          { name: "Gulrot", quantity: "2", unit: "stk" },
          { name: "gulrot", quantity: "1", unit: "stk" },
          { name: "x".repeat(61), quantity: "", unit: "stk" },
        ],
        existing,
      ),
    ).toEqual({
      ok: false,
      errors: {
        0: "Hvitløk måles i fedd.",
        1: "Skriv mengden som et tall, f.eks. 2, 1,5 eller 1/2.",
        3: "gulrot står allerede i oppskriften.",
        4: "Navnet kan ha maks 60 tegn.",
      },
    });
  });

  it("lister alle gyldige enheter når enheten ikke passer", () => {
    const result = resolveRecipeLines(
      [{ name: "Melk", quantity: "1", unit: "kg" }],
      existing,
    );
    expect(result).toEqual({
      ok: false,
      errors: { 0: "Melk måles i krm, ts, ss, ml, dl, l." },
    });
  });
});
