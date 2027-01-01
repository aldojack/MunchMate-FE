import Fade from "@mui/material/Fade";
import { type FormEvent, useEffect, useState } from "react";

import Button from "@/components/ui/Button/Button";
import Message from "@/components/ui/Message/Message";

import NameField from "./NameField";

import { saveDisplayName } from "../api/members";

const SAVED_MESSAGE_MS = 3000;

type EditNameFormProps = { initialName: string; onSaved: () => void };

const EditNameForm = ({ initialName, onSaved }: EditNameFormProps) => {
  const [name, setName] = useState(initialName);
  const [savedName, setSavedName] = useState(initialName);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSavedShown, setIsSavedShown] = useState(false);

  useEffect(() => {
    if (!isSavedShown) return;
    const timer = setTimeout(() => setIsSavedShown(false), SAVED_MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [isSavedShown]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const displayName = name.trim();
    if (!displayName) {
      setError("Enter your name.");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    setIsSavedShown(false);
    try {
      await saveDisplayName(displayName);
      setName(displayName);
      setSavedName(displayName);
      setIsSavedShown(true);
      onSaved();
    } catch (error) {
      console.error("Could not save the name", error);
      setError(
        "Your name was not saved. Check your connection and try again.",
      );
    }
    setIsSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <NameField value={name} onChange={setName} />
      {error && <Message tone="error">{error}</Message>}
      <div className="flex items-center gap-3">
        <Button
          name={isSubmitting ? "Saving…" : "Save name"}
          type="submit"
          disabled={isSubmitting || name.trim() === savedName}
        />
        {/* Always present, so that screen readers announce the bubble */}
        <span role="status">
          <Fade in={isSavedShown} timeout={400} unmountOnExit>
            <span className="relative inline-block rounded-md bg-text px-3 py-1.5 text-sm text-background shadow-md">
              <span
                aria-hidden="true"
                className="absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-text"
              />
              Name saved
            </span>
          </Fade>
        </span>
      </div>
    </form>
  );
};

export default EditNameForm;
