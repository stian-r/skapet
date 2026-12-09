import { UsersIcon } from "lucide-react";
import { Link } from "react-router";
import { buttonVariants } from "~/components/ui/button";

export function PageHeader({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-4 flex items-center justify-between gap-2">
      <h1 className="font-heading text-2xl font-semibold">{title}</h1>
      <div className="flex items-center gap-1">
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
