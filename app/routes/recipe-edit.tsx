import { data, redirect } from "react-router";
import { PageHeader } from "~/components/page-header";
import { RecipeForm } from "~/components/recipe-form";
import {
  getRecipe,
  listIngredients,
  updateRecipe,
} from "~/db/queries/recipes.server";
import { formatQuantityInput, fromBase } from "~/domain/units";
import { requireUuid } from "~/lib/params";
import { parseRecipeForm } from "~/lib/recipe-form.server";
import { currentUserContext } from "~/lib/session.server";
import type { Route } from "./+types/recipe-edit";

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    { title: `Rediger ${loaderData?.recipe.name ?? "oppskrift"} – Skapet` },
  ];
}

export async function loader({ params, context }: Route.LoaderArgs) {
  const me = context.get(currentUserContext);
  const recipe = await getRecipe(me.householdId, requireUuid(params.recipeId));
  if (!recipe) throw data("Fant ikke oppskriften.", { status: 404 });
  return { recipe, ingredients: await listIngredients(me.householdId) };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const me = context.get(currentUserContext);
  const recipeId = requireUuid(params.recipeId);
  const form = parseRecipeForm(
    await request.formData(),
    await listIngredients(me.householdId),
  );
  if (!form.ok) return data(form, { status: 400 });

  const updated = await updateRecipe(me.householdId, recipeId, form.input);
  if (!updated) throw data("Fant ikke oppskriften.", { status: 404 });
  return redirect(`/oppskrifter/${recipeId}`);
}

export default function RecipeEdit({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { recipe, ingredients } = loaderData;
  const detail = `/oppskrifter/${recipe.id}`;

  return (
    <>
      <PageHeader title="Rediger oppskrift" back={detail} />
      <RecipeForm
        defaults={
          actionData?.values ?? {
            name: recipe.name,
            servings: String(recipe.servings),
            instructions: recipe.instructions ?? "",
            lines: recipe.lines.map((line) => ({
              name: line.name,
              quantity:
                line.quantity === null
                  ? ""
                  : formatQuantityInput(fromBase(line.quantity, line.unit)),
              unit: line.unit,
            })),
          }
        }
        ingredients={ingredients}
        errors={actionData?.errors}
        submitLabel="Lagre endringer"
        cancelTo={detail}
      />
    </>
  );
}
