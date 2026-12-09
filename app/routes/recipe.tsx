import { PencilIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { data, Form, Link, redirect } from "react-router";
import { PageHeader } from "~/components/page-header";
import { Button, buttonVariants } from "~/components/ui/button";
import { deleteRecipe, getRecipe } from "~/db/queries/recipes.server";
import { formatAmount } from "~/domain/units";
import { requireUuid } from "~/lib/params";
import { currentUserContext } from "~/lib/session.server";
import type { Route } from "./+types/recipe";

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: `${loaderData?.recipe.name ?? "Oppskrift"} – Skapet` }];
}

export async function loader({ params, context }: Route.LoaderArgs) {
  const me = context.get(currentUserContext);
  const recipe = await getRecipe(me.householdId, requireUuid(params.recipeId));
  if (!recipe) throw data("Fant ikke oppskriften.", { status: 404 });
  return { recipe };
}

// Eneste handling på siden er sletting.
export async function action({ params, context }: Route.ActionArgs) {
  const me = context.get(currentUserContext);
  await deleteRecipe(me.householdId, requireUuid(params.recipeId));
  return redirect("/oppskrifter");
}

export default function Recipe({ loaderData }: Route.ComponentProps) {
  const { recipe } = loaderData;
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      <PageHeader title={recipe.name} back="/oppskrifter">
        <Link
          to={`/oppskrifter/${recipe.id}/rediger`}
          aria-label="Rediger"
          className={buttonVariants({ variant: "ghost", size: "icon" })}
        >
          <PencilIcon aria-hidden />
        </Link>
      </PageHeader>

      <div className="flex flex-col gap-6">
        <section aria-labelledby="ingredients-heading">
          <h2 id="ingredients-heading" className="mb-2 font-semibold">
            Ingredienser{" "}
            <span className="font-normal text-muted-foreground">
              · {recipe.servings} porsjoner
            </span>
          </h2>
          {recipe.lines.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Ingen ingredienser lagt inn.
            </p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {recipe.lines.map((line) => (
                <li
                  key={line.ingredientId}
                  className="flex justify-between gap-4 px-4 py-2.5"
                >
                  <span>{line.name}</span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    {line.quantity === null
                      ? "etter smak"
                      : formatAmount(line.quantity, line.unit)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {recipe.instructions && (
          <section aria-labelledby="instructions-heading">
            <h2 id="instructions-heading" className="mb-2 font-semibold">
              Fremgangsmåte
            </h2>
            <p className="whitespace-pre-line">{recipe.instructions}</p>
          </section>
        )}

        {confirmDelete ? (
          <Form
            method="post"
            className="flex flex-col gap-2 rounded-lg border border-destructive/40 p-4"
          >
            <p className="text-sm">
              Slette «{recipe.name}»? Dette kan ikke angres.
            </p>
            <div className="flex gap-2">
              <Button type="submit" variant="destructive" className="flex-1">
                Slett oppskrift
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmDelete(false)}
              >
                Avbryt
              </Button>
            </div>
          </Form>
        ) : (
          <Button
            type="button"
            variant="ghost"
            className="self-start text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2Icon aria-hidden />
            Slett
          </Button>
        )}
      </div>
    </>
  );
}
