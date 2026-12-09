import { describe, expect, it } from "vitest";
import { cleanIngredientName, ingredientKey } from "./ingredient";

describe("ingrediensnavn", () => {
  it("rydder mellomrom", () => {
    expect(cleanIngredientName("  rød   løk ")).toBe("rød løk");
  });

  it("gir samme nøkkel uavhengig av store bokstaver og mellomrom", () => {
    expect(ingredientKey(" Rød  Løk")).toBe(ingredientKey("rød løk"));
    expect(ingredientKey("ÆRTER")).toBe("ærter");
  });
});
