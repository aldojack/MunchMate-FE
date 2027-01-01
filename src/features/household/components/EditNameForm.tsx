import { type FormEvent, useEffect, useState } from "react";

import Button from "@/components/ui/Button/Button";
import Message from "@/components/ui/Message/Message";

import NameField from "./NameField";

import { saveDisplayName } from "../api/members";

const SAVED_MESSAGE_MS = 4000;

type EditNameFormProps = { initialName: string; onSaved: () => void };

const EditNameForm = ({ initialName, onSaved }: EditNameFormProps) => {
  const [name, setName] = useState(initialName);
  const [savedName, setSavedName] = useState(initialName);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<{
    tone: "error" | "info";
    text: string;
  } | null>(null);

  // Errors stay until the next try
  useEffect(() => {
    if (result?.tone !== "info") return;
    const timer = setTimeout(() => setResult(null), SAVED_MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [result]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const displayName = name.trim();
    if (!displayName) {
      setResult({ tone: "error", text: "Enter your name." });
      return;
    }
    setIsSubmitting(true);
    setResult(null);
    try {
      await saveDisplayName(displayName);
      setName(displayName);
      setSavedName(displayName);
      setResult({ tone: "info", text: "Your name was saved." });
      onSaved();
    } catch (error) {
      console.error("Could not save the name", error);
      setResult({
        tone: "error",
        text: "Your name was not saved. Check your connection and try again.",
      });
    }
    setIsSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <NameField value={name} onChange={setName} />
      {result && <Message tone={result.tone}>{result.text}</Message>}
      <Button
        name={isSubmitting ? "Saving…" : "Save name"}
        type="submit"
        disabled={isSubmitting || name.trim() === savedName}
      />
    </form>
  );
};

export default EditNameForm;
