/** Rydder et ingrediensnavn slik det skal lagres: trimmet, enkle mellomrom. */
export function cleanIngredientName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

/** Nøkkel for å sammenligne navn: «Hvitløk» og « hvitløk » er samme ingrediens. */
export function ingredientKey(name: string): string {
  return cleanIngredientName(name).toLocaleLowerCase("nb-NO");
}
