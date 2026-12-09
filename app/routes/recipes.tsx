import { ChevronRightIcon, PlusIcon } from "lucide-react";
import { Link } from "react-router";
import { PageHeader } from "~/components/page-header";
import { buttonVariants } from "~/components/ui/button";
import { listRecipes } from "~/db/queries/recipes.server";
import { currentUserContext } from "~/lib/session.server";
import type { Route } from "./+types/recipes";

export function meta() {
  return [{ title: "Oppskrifter – Skapet" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  const me = context.get(currentUserContext);
  return { recipes: await listRecipes(me.householdId) };
}

export default function Recipes({ loaderData }: Route.ComponentProps) {
  const { recipes } = loaderData;

  return (
    <>
      <PageHeader title="Oppskrifter">
        <Link to="/oppskrifter/ny" className={buttonVariants({ size: "sm" })}>
          <PlusIcon aria-hidden />
          Ny
        </Link>
      </PageHeader>

      {recipes.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-8 text-center">
          <p className="font-medium">Ingen oppskrifter ennå</p>
          <p className="text-sm text-muted-foreground">
            Legg inn middagene dere lager ofte, så kan dere planlegge uka og få
            handlelisten automatisk.
          </p>
          <Link to="/oppskrifter/ny" className={buttonVariants()}>
            <PlusIcon aria-hidden />
            Legg inn første oppskrift
          </Link>
        </div>
      ) : (
        <ul className="divide-y rounded-lg border">
          {recipes.map((recipe) => (
            <li key={recipe.id}>
              <Link
                to={`/oppskrifter/${recipe.id}`}
                className="flex min-h-14 items-center justify-between gap-2 px-4 py-2 hover:bg-muted/50"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">{recipe.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {recipe.servings} porsjoner · {recipe.ingredientCount}{" "}
                    {recipe.ingredientCount === 1
                      ? "ingrediens"
                      : "ingredienser"}
                  </span>
                </span>
                <ChevronRightIcon
                  aria-hidden
                  className="size-4 shrink-0 text-muted-foreground"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
