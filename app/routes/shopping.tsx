import { PageHeader } from "~/components/page-header";

export function meta() {
  return [{ title: "Handleliste – Skapet" }];
}

export default function Shopping() {
  return (
    <>
      <PageHeader title="Handleliste" />
      <p className="text-muted-foreground">Handlelisten kommer her.</p>
    </>
  );
}
