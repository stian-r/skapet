import { data, redirect } from "react-router";
import { PageHeader } from "~/components/page-header";
import { RecipeForm } from "~/components/recipe-form";
import { createRecipe, listIngredients } from "~/db/queries/recipes.server";
import { parseRecipeForm } from "~/lib/recipe-form.server";
import { currentUserContext } from "~/lib/session.server";
import type { Route } from "./+types/recipe-new";

export function meta() {
  return [{ title: "Ny oppskrift – Skapet" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  const me = context.get(currentUserContext);
  return { ingredients: await listIngredients(me.householdId) };
}

export async function action({ request, context }: Route.ActionArgs) {
  const me = context.get(currentUserContext);
  const form = parseRecipeForm(
    await request.formData(),
    await listIngredients(me.householdId),
  );
  if (!form.ok) return data(form, { status: 400 });

  const id = await createRecipe(me.householdId, form.input);
  return redirect(`/oppskrifter/${id}`);
}

export default function RecipeNew({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  return (
    <>
      <PageHeader title="Ny oppskrift" back="/oppskrifter" />
      <RecipeForm
        defaults={
          actionData?.values ?? {
            name: "",
            servings: "4",
            instructions: "",
            lines: [],
          }
        }
        ingredients={loaderData.ingredients}
        errors={actionData?.errors}
        submitLabel="Lagre oppskrift"
        cancelTo="/oppskrifter"
      />
    </>
  );
}
