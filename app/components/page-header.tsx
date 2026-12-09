import { ChevronLeftIcon, UsersIcon } from "lucide-react";
import { Link } from "react-router";
import { buttonVariants } from "~/components/ui/button";

export function PageHeader({
  title,
  back,
  children,
}: {
  title: string;
  /** Viser en tilbakeknapp til denne stien. */
  back?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-4 flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-1">
        {back && (
          <Link
            to={back}
            aria-label="Tilbake"
            className={buttonVariants({
              variant: "ghost",
              size: "icon",
              className: "-ml-2",
            })}
          >
            <ChevronLeftIcon aria-hidden />
          </Link>
        )}
        <h1 className="truncate font-heading text-2xl font-semibold">
          {title}
        </h1>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {children}
        {/* Vanlig lenke med knappestil: Base UI sin Button gir role="button". */}
        <Link
          to="/husstand"
          aria-label="Husstand"
          className={buttonVariants({ variant: "ghost", size: "icon" })}
        >
          <UsersIcon aria-hidden />
        </Link>
      </div>
    </header>
  );
}
