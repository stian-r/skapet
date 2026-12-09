import {
  BookOpenIcon,
  CalendarDaysIcon,
  type LucideIcon,
  RefrigeratorIcon,
  ShoppingCartIcon,
} from "lucide-react";
import { NavLink } from "react-router";
import { cn } from "~/lib/utils";

const tabs: { to: string; label: string; icon: LucideIcon }[] = [
  { to: "/uke", label: "Uke", icon: CalendarDaysIcon },
  { to: "/handleliste", label: "Handleliste", icon: ShoppingCartIcon },
  { to: "/kjoleskap", label: "Kjøleskap", icon: RefrigeratorIcon },
  { to: "/oppskrifter", label: "Oppskrifter", icon: BookOpenIcon },
];

export function BottomNav() {
  return (
    <nav
      aria-label="Hovedmeny"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-[backdrop-filter]:bg-background/80"
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-4">
        {tabs.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) =>
                cn(
                  "flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground transition-colors",
                  isActive && "text-foreground",
                )
              }
            >
              <Icon aria-hidden className="size-5" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
