import type { InputHTMLAttributes } from "react";

type FormFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  hint?: string;
};

const FormField = ({ id, label, hint, ...input }: FormFieldProps) => (
  <div className="flex flex-col gap-1">
    <label htmlFor={id} className="text-sm font-medium text-text">
      {label}
    </label>
    <input
      {...input}
      id={id}
      required
      aria-describedby={hint ? `${id}-hint` : undefined}
      className="w-full rounded-lg border-2 border-accent bg-background px-3 py-2 text-base text-text focus:outline-2 focus:outline-primary"
    />
    {hint && (
      <p id={`${id}-hint`} className="text-sm text-text/70">
        {hint}
      </p>
    )}
  </div>
);

export default FormField;
