import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Link, redirect } from "react-router";
import { PageHeader } from "~/components/page-header";
import { buttonVariants } from "~/components/ui/button";
import { listMealPlan } from "~/db/queries/meal-plan.server";
import {
  addDays,
  formatDayMonth,
  formatWeekday,
  formatWeekParam,
  formatWeekRange,
  isoWeek,
  parseWeekParam,
  startOfWeek,
  today,
  weekDays,
} from "~/domain/week";
import { currentUserContext } from "~/lib/session.server";
import { cn } from "~/lib/utils";
import type { Route } from "./+types/week";

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    { title: loaderData ? `Uke ${loaderData.week} – Skapet` : "Uke – Skapet" },
  ];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const me = context.get(currentUserContext);
  const param = new URL(request.url).searchParams.get("uke");
  const now = today();
  const monday = param ? parseWeekParam(param) : startOfWeek(now);
  if (!monday) throw redirect("/uke");

  const entries = await listMealPlan(
    me.householdId,
    monday,
    addDays(monday, 6),
  );
  return {
    monday,
    week: isoWeek(monday).week,
    today: now,
    days: weekDays(monday).map((date) => ({
      date,
      entry: entries.find((e) => e.date === date) ?? null,
    })),
  };
}

function weekHref(monday: string) {
  return `/uke?uke=${formatWeekParam(monday)}`;
}

export default function Week({ loaderData }: Route.ComponentProps) {
  const { monday, week, today, days } = loaderData;
  const isCurrentWeek = startOfWeek(today) === monday;

  return (
    <>
      <PageHeader title={`Uke ${week}`} />

      <div className="mb-3 flex items-center gap-1">
        <Link
          to={weekHref(addDays(monday, -7))}
          aria-label="Forrige uke"
          className={buttonVariants({ variant: "ghost", size: "icon" })}
        >
          <ChevronLeftIcon aria-hidden />
        </Link>
        <p className="flex-1 text-center text-sm text-muted-foreground">
          {formatWeekRange(monday)}
        </p>
        <Link
          to={weekHref(addDays(monday, 7))}
          aria-label="Neste uke"
          className={buttonVariants({ variant: "ghost", size: "icon" })}
        >
          <ChevronRightIcon aria-hidden />
        </Link>
      </div>

      <ul className="divide-y rounded-lg border">
        {days.map(({ date, entry }) => {
          const isToday = date === today;
          return (
            <li key={date}>
              <Link
                to={`/uke/${date}`}
                aria-current={isToday ? "date" : undefined}
                className={cn(
                  "flex min-h-16 items-center gap-4 px-4 py-2 hover:bg-muted/50",
                  date < today && "opacity-60",
                )}
              >
                <span className="flex w-20 shrink-0 flex-col">
                  <span className={cn("text-sm", isToday && "font-semibold")}>
                    {formatWeekday(date)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {isToday ? "I dag" : formatDayMonth(date)}
                  </span>
                </span>
                {entry ? (
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">
                      {entry.recipeName}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {entry.servings} porsjoner
                    </span>
                  </span>
                ) : (
                  <span className="text-sm text-muted-foreground">
                    Velg middag
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      {!isCurrentWeek && (
        <Link
          to="/uke"
          className={buttonVariants({
            variant: "outline",
            className: "mt-4 w-full",
          })}
        >
          Gå til denne uka
        </Link>
      )}
    </>
  );
}
