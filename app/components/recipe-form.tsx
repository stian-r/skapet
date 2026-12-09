import { PlusIcon, XIcon } from "lucide-react";
import { useId, useState } from "react";
import { Form, Link, useNavigation } from "react-router";
import { TextField } from "~/components/text-field";
import { Button, buttonVariants } from "~/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "~/components/ui/native-select";
import { Textarea } from "~/components/ui/textarea";
import { ingredientKey } from "~/domain/ingredient";
import type { ExistingIngredient } from "~/domain/recipe";
import {
  type BaseUnit,
  defaultUnitFor,
  isCompatible,
  isUnit,
  type Unit,
  unitsFor,
} from "~/domain/units";
import type { FieldErrors } from "~/lib/form";

export type RecipeFormDefaults = {
  name: string;
  servings: string;
  instructions: string;
  lines: { name: string; quantity: string; unit: string }[];
};

type Row = { key: number; name: string; quantity: string; unit: string };

const unitGroups: { label: string; units: Unit[] }[] = [
  { label: "Vekt", units: unitsFor("g") },
  { label: "Volum", units: unitsFor("ml") },
  {
    label: "Antall",
    units: (["stk", "boks", "pk", "fedd", "bunt"] as const).flatMap((b) =>
      unitsFor(b),
    ),
  },
];

let nextKey = 0;
const emptyRow = (): Row => ({
  key: nextKey++,
  name: "",
  quantity: "",
  unit: "g",
});

export function RecipeForm({
  defaults,
  ingredients,
  errors = {},
  submitLabel,
  cancelTo,
}: {
  defaults: RecipeFormDefaults;
  ingredients: ExistingIngredient[];
  errors?: FieldErrors;
  submitLabel: string;
  cancelTo: string;
}) {
  const navigation = useNavigation();
  const submitting = navigation.state === "submitting";
  const datalistId = useId();
  const byKey = new Map(ingredients.map((i) => [ingredientKey(i.name), i]));

  const [rows, setRows] = useState<Row[]>(() =>
    defaults.lines.length > 0
      ? defaults.lines.map((l) => ({ ...l, key: nextKey++ }))
      : [emptyRow()],
  );

  function update(key: number, patch: Partial<Row>) {
    setRows((current) =>
      current.map((row) => {
        if (row.key !== key) return row;
        const next = { ...row, ...patch };
        // Kjent ingrediens: bytt til en enhet som passer hvis valgt enhet ikke gjør det.
        const match = byKey.get(ingredientKey(next.name));
        if (
          match &&
          (!isUnit(next.unit) || !isCompatible(next.unit, match.baseUnit))
        ) {
          next.unit = defaultUnitFor(match.baseUnit);
        }
        return next;
      }),
    );
  }

  return (
    <Form method="post" noValidate>
      <FieldGroup>
        <TextField
          label="Navn"
          name="name"
          defaultValue={defaults.name}
          error={errors.name}
          required
        />
        <TextField
          label="Porsjoner"
          name="servings"
          inputMode="numeric"
          defaultValue={defaults.servings}
          error={errors.servings}
          className="w-24"
          required
        />

        <FieldSet>
          <FieldLegend>Ingredienser</FieldLegend>
          <datalist id={datalistId}>
            {ingredients.map((i) => (
              <option key={i.id} value={i.name} />
            ))}
          </datalist>
          <ul className="flex flex-col gap-4">
            {rows.map((row, index) => {
              const match = byKey.get(ingredientKey(row.name));
              const error = errors[`line.${index}`];
              const label = `ingrediens ${index + 1}`;
              return (
                <li key={row.key} className="flex flex-col gap-1.5">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      name="lineName"
                      list={datalistId}
                      aria-label={`Navn på ${label}`}
                      aria-invalid={error ? true : undefined}
                      placeholder="F.eks. løk"
                      autoComplete="off"
                      value={row.name}
                      onChange={(e) =>
                        update(row.key, { name: e.target.value })
                      }
                      className="sm:flex-1"
                    />
                    <div className="flex gap-2">
                      <Input
                        name="lineQuantity"
                        aria-label={`Mengde for ${label}`}
                        inputMode="decimal"
                        placeholder="Mengde"
                        value={row.quantity}
                        onChange={(e) =>
                          update(row.key, { quantity: e.target.value })
                        }
                        className="w-24"
                      />
                      <UnitSelect
                        label={`Enhet for ${label}`}
                        value={row.unit}
                        onlyFor={match?.baseUnit}
                        onChange={(unit) => update(row.key, { unit })}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Fjern ${row.name.trim() || label}`}
                        onClick={() =>
                          setRows((current) => {
                            const rest = current.filter(
                              (r) => r.key !== row.key,
                            );
                            return rest.length > 0 ? rest : [emptyRow()];
                          })
                        }
                      >
                        <XIcon aria-hidden />
                      </Button>
                    </div>
                  </div>
                  {error ? (
                    <FieldError>{error}</FieldError>
                  ) : (
                    row.name.trim() !== "" &&
                    !match && (
                      <p className="text-xs text-muted-foreground">
                        Ny ingrediens
                      </p>
                    )
                  )}
                </li>
              );
            })}
          </ul>
          <Button
            type="button"
            variant="outline"
            onClick={() => setRows((current) => [...current, emptyRow()])}
          >
            <PlusIcon aria-hidden />
            Legg til ingrediens
          </Button>
          {errors.lines && <FieldError>{errors.lines}</FieldError>}
        </FieldSet>

        <Field data-invalid={errors.instructions ? true : undefined}>
          <FieldLabel htmlFor="field-instructions">Fremgangsmåte</FieldLabel>
          <Textarea
            id="field-instructions"
            name="instructions"
            rows={6}
            defaultValue={defaults.instructions}
            aria-invalid={errors.instructions ? true : undefined}
          />
          {errors.instructions && (
            <FieldError>{errors.instructions}</FieldError>
          )}
        </Field>

        <div className="flex gap-2">
          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="flex-1"
          >
            {submitting ? "Lagrer …" : submitLabel}
          </Button>
          <Link
            to={cancelTo}
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            Avbryt
          </Link>
        </div>
      </FieldGroup>
    </Form>
  );
}

function UnitSelect({
  label,
  value,
  onlyFor,
  onChange,
}: {
  label: string;
  value: string;
  onlyFor: BaseUnit | undefined;
  onChange: (unit: string) => void;
}) {
  return (
    <NativeSelect
      name="lineUnit"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-28"
    >
      {onlyFor
        ? unitsFor(onlyFor).map((u) => (
            <NativeSelectOption key={u} value={u}>
              {u}
            </NativeSelectOption>
          ))
        : unitGroups.map((group) => (
            <NativeSelectOptGroup key={group.label} label={group.label}>
              {group.units.map((u) => (
                <NativeSelectOption key={u} value={u}>
                  {u}
                </NativeSelectOption>
              ))}
            </NativeSelectOptGroup>
          ))}
    </NativeSelect>
  );
}
