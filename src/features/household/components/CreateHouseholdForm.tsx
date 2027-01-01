import { type FormEvent, useState } from "react";

import Button from "@/components/ui/Button/Button";
import FormField from "@/components/ui/FormField/FormField";
import Message from "@/components/ui/Message/Message";

import { createHousehold } from "../api/household";

// Matches the limit in the database
const MAX_NAME_LENGTH = 50;

type CreateHouseholdFormProps = {
  initialName: string;
  /** Called when the account's household status may have changed. */
  onChange: () => void;
};

const CreateHouseholdForm = ({
  initialName,
  onChange,
}: CreateHouseholdFormProps) => {
  const [name, setName] = useState(initialName);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const displayName = name.trim();
    if (!displayName) {
      setError("Enter your name.");
      return;
    }
    setIsSubmitting(true);
    setError(null);

    const result = await createHousehold(displayName);
    if (result === "failed") {
      setError(
        "Your household was not created. Check your connection and try again.",
      );
      setIsSubmitting(false);
      return;
    }
    // Any other answer means the screen is out of date, such as when the
    // household was already created in another tab
    onChange();
  };

  return (
    <>
      <p>
        A household shares its recipes, meal plan, and shopping list. You can
        belong to one household.
      </p>
      {error && <Message tone="error">{error}</Message>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormField
          id="display-name"
          label="Your name"
          hint="Shown to the other people in your household"
          autoComplete="name"
          maxLength={MAX_NAME_LENGTH}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button
          name={isSubmitting ? "Creating household…" : "Create household"}
          type="submit"
          disabled={isSubmitting}
        />
      </form>
    </>
  );
};

export default CreateHouseholdForm;
