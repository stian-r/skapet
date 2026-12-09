import { Field, FieldError, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";

type TextFieldProps = React.ComponentProps<typeof Input> & {
  label: string;
  name: string;
  error?: string | undefined;
};

export function TextField({ label, name, error, ...props }: TextFieldProps) {
  const id = `field-${name}`;
  const errorId = `${id}-error`;
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  );
}
