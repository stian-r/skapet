import type { Route } from "./+types/home";

export function meta(_: Route.MetaArgs) {
  return [{ title: "Skapet" }];
}

export default function Home() {
  return (
    <main className="p-4">
      <h1 className="text-2xl font-semibold">Skapet</h1>
    </main>
  );
}
