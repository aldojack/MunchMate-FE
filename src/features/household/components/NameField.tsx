import FormField from "@/components/ui/FormField/FormField";

// Matches the limit in the database
const MAX_NAME_LENGTH = 50;

type NameFieldProps = { value: string; onChange: (name: string) => void };

const NameField = ({ value, onChange }: NameFieldProps) => (
  <FormField
    id="display-name"
    label="Your name"
    hint="Shown to the other people in your household"
    autoComplete="name"
    maxLength={MAX_NAME_LENGTH}
    value={value}
    onChange={(event) => onChange(event.target.value)}
  />
);

export default NameField;
