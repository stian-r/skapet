import { PageHeader } from "~/components/page-header";

export function meta() {
  return [{ title: "Oppskrifter – Skapet" }];
}

export default function Recipes() {
  return (
    <>
      <PageHeader title="Oppskrifter" />
      <p className="text-muted-foreground">Oppskriftene kommer her.</p>
    </>
  );
}
