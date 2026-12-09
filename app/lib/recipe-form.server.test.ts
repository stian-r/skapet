import { describe, expect, it } from "vitest";
import { parseRecipeForm } from "./recipe-form.server";

function form(
  header: Record<string, string>,
  lines: [name: string, quantity: string, unit: string][],
) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(header)) fd.set(k, v);
  for (const [name, quantity, unit] of lines) {
    fd.append("lineName", name);
    fd.append("lineQuantity", quantity);
    fd.append("lineUnit", unit);
  }
  return fd;
}

const existing = [{ id: "melk", name: "Melk", baseUnit: "ml" as const }];

describe("parseRecipeForm", () => {
  it("gir oppskrift med tolket mengde og tom fremgangsmåte som null", () => {
    const result = parseRecipeForm(
      form({ name: " Pannekaker ", servings: "4", instructions: " " }, [
        ["melk", "5", "dl"],
        ["", "", "g"],
      ]),
      existing,
    );

    expect(result).toEqual({
      ok: true,
      input: {
        name: "Pannekaker",
        servings: 4,
        instructions: null,
        lines: [
          {
            ingredient: { kind: "existing", id: "melk" },
            quantity: 500,
            unit: "dl",
          },
        ],
      },
    });
  });

  it("samler feil for felt og linjer, og returnerer det som ble skrevet", () => {
    const result = parseRecipeForm(
      form({ name: "", servings: "0", instructions: "" }, [
        ["Melk", "1", "kg"],
        ["Egg", "3", "kopp"],
      ]),
      existing,
    );

    expect(result).toEqual({
      ok: false,
      errors: {
        name: "Gi oppskriften et navn.",
        servings: "Minst 1 porsjon.",
        "line.0": "Melk måles i krm, ts, ss, ml, dl, l.",
        "line.1": "Velg en enhet.",
      },
      values: {
        name: "",
        servings: "0",
        instructions: "",
        lines: [
          { name: "Melk", quantity: "1", unit: "kg" },
          { name: "Egg", quantity: "3", unit: "kopp" },
        ],
      },
    });
  });

  it("avviser porsjoner som ikke er et helt tall", () => {
    const result = parseRecipeForm(
      form({ name: "Suppe", servings: "fire", instructions: "" }, []),
      [],
    );
    expect(result.ok).toBe(false);
    expect(!result.ok && result.errors.servings).toBe(
      "Skriv antall porsjoner.",
    );
  });
});
