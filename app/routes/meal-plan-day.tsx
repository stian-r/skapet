import { CheckIcon, MinusIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { data, Form, Link, redirect, useFetcher } from "react-router";
import { z } from "zod";
import { PageHeader } from "~/components/page-header";
import { Button, buttonVariants } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  getMealPlanEntry,
  removeMealPlanEntry,
  setMealPlanRecipe,
  setMealPlanServings,
} from "~/db/queries/meal-plan.server";
import { listRecipes } from "~/db/queries/recipes.server";
import { ingredientKey } from "~/domain/ingredient";
import { MAX_SERVINGS } from "~/domain/recipe";
import {
  formatDayMonth,
  formatWeekday,
  formatWeekParam,
  isIsoDate,
} from "~/domain/week";
import { currentUserContext } from "~/lib/session.server";
import { cn } from "~/lib/utils";
import type { Route } from "./+types/meal-plan-day";

// Søkefeltet vises først når listen blir lang nok til å trenge det.
const SEARCH_THRESHOLD = 6;

function requireDate(value: string | undefined): string {
  if (!value || !isIsoDate(value)) {
    throw data("Fant ikke siden.", { status: 404 });
  }
  return value;
}

function weekHref(date: string) {
  return `/uke?uke=${formatWeekParam(date)}`;
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: `${loaderData?.title ?? "Middag"} – Skapet` }];
}

export async function loader({ params, context }: Route.LoaderArgs) {
  const me = context.get(currentUserContext);
  const date = requireDate(params.date);
  const [entry, recipes] = await Promise.all([
    getMealPlanEntry(me.householdId, date),
    listRecipes(me.householdId),
  ]);
  return {
    date,
    title: `${formatWeekday(date)} ${formatDayMonth(date)}`,
    entry,
    recipes,
  };
}

const actionSchema = z.discriminatedUnion("intent", [
  z.object({ intent: z.literal("velg"), recipeId: z.uuid() }),
  z.object({
    intent: z.literal("porsjoner"),
    servings: z.coerce.number().int().min(1).max(MAX_SERVINGS),
  }),
  z.object({ intent: z.literal("fjern") }),
]);

export async function action({ params, request, context }: Route.ActionArgs) {
  const me = context.get(currentUserContext);
  const date = requireDate(params.date);
  const parsed = actionSchema.safeParse(
    Object.fromEntries(await request.formData()),
  );
  if (!parsed.success) throw data("Ugyldig forespørsel.", { status: 400 });

  const input = parsed.data;
  switch (input.intent) {
    case "velg": {
      const ok = await setMealPlanRecipe(me.householdId, date, input.recipeId);
      if (!ok) {
        return data(
          { error: "Fant ikke oppskriften. Den kan ha blitt slettet." },
          { status: 404 },
        );
      }
      return redirect(weekHref(date));
    }
    case "porsjoner":
      await setMealPlanServings(me.householdId, date, input.servings);
      return null;
    case "fjern":
      await removeMealPlanEntry(me.householdId, date);
      return redirect(weekHref(date));
  }
}

export default function MealPlanDay({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { date, title, entry, recipes } = loaderData;
  const [search, setSearch] = useState("");
  const shown = recipes.filter((r) =>
    ingredientKey(r.name).includes(ingredientKey(search)),
  );

  return (
    <>
      <PageHeader title={title} back={weekHref(date)} />

      <div className="flex flex-col gap-6">
        {entry && (
          <section
            aria-label="Planlagt middag"
            className="flex flex-col gap-3 rounded-lg border p-4"
          >
            <Link
              to={`/oppskrifter/${entry.recipeId}`}
              className="font-heading text-lg font-semibold underline-offset-4 hover:underline"
            >
              {entry.recipeName}
            </Link>
            <ServingsStepper servings={entry.servings} />
            <Form method="post">
              <input type="hidden" name="intent" value="fjern" />
              <Button
                type="submit"
                variant="ghost"
                className="-ml-2 text-destructive"
              >
                <Trash2Icon aria-hidden />
                Fjern middag
              </Button>
            </Form>
          </section>
        )}

        <section
          aria-labelledby="choose-heading"
          className="flex flex-col gap-2"
        >
          <h2 id="choose-heading" className="font-semibold">
            {entry ? "Bytt middag" : "Velg middag"}
          </h2>

          {actionData?.error && (
            <p role="alert" className="text-sm text-destructive">
              {actionData.error}
            </p>
          )}

          {recipes.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed p-4">
              <p className="text-sm text-muted-foreground">
                Dere har ingen oppskrifter ennå.
              </p>
              <Link to="/oppskrifter/ny" className={buttonVariants()}>
                <PlusIcon aria-hidden />
                Ny oppskrift
              </Link>
            </div>
          ) : (
            <>
              {recipes.length > SEARCH_THRESHOLD && (
                <Input
                  type="search"
                  aria-label="Søk i oppskrifter"
                  placeholder="Søk"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              )}
              <Form method="post">
                <input type="hidden" name="intent" value="velg" />
                <ul className="divide-y rounded-lg border">
                  {shown.map((recipe) => {
                    const selected = recipe.id === entry?.recipeId;
                    return (
                      <li key={recipe.id}>
                        <button
                          type="submit"
                          name="recipeId"
                          value={recipe.id}
                          aria-pressed={selected}
                          className={cn(
                            "flex min-h-14 w-full items-center justify-between gap-2 px-4 py-2 text-left hover:bg-muted/50",
                            selected && "bg-muted/50",
                          )}
                        >
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate font-medium">
                              {recipe.name}
                            </span>
                            <span className="text-sm text-muted-foreground">
                              {recipe.servings} porsjoner
                            </span>
                          </span>
                          {selected && (
                            <CheckIcon
                              aria-hidden
                              className="size-4 shrink-0"
                            />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {shown.length === 0 && (
                  <p className="px-1 py-3 text-sm text-muted-foreground">
                    Ingen oppskrifter passer «{search}».
                  </p>
                )}
              </Form>
            </>
          )}
        </section>
      </div>
    </>
  );
}

/** Endrer porsjoner uten å navigere, og viser ny verdi med en gang. */
function ServingsStepper({ servings }: { servings: number }) {
  const fetcher = useFetcher();
  const pending = fetcher.formData?.get("servings");
  const value = typeof pending === "string" ? Number(pending) : servings;

  return (
    <fetcher.Form method="post" className="flex items-center gap-3">
      <input type="hidden" name="intent" value="porsjoner" />
      <Button
        type="submit"
        name="servings"
        value={value - 1}
        variant="outline"
        size="icon"
        aria-label="Færre porsjoner"
        disabled={value <= 1}
      >
        <MinusIcon aria-hidden />
      </Button>
      <output aria-live="polite" className="min-w-24 text-center tabular-nums">
        {value} porsjoner
      </output>
      <Button
        type="submit"
        name="servings"
        value={value + 1}
        variant="outline"
        size="icon"
        aria-label="Flere porsjoner"
        disabled={value >= MAX_SERVINGS}
      >
        <PlusIcon aria-hidden />
      </Button>
    </fetcher.Form>
  );
}
