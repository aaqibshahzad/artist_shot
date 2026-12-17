"use client";

import { useId, useState, type ChangeEvent, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { caretAfterFormat, formatPhone } from "@/lib/phone";
import { EMPTY_FORM, MAX_AGE, toFormValues, toUserInput, validateUser } from "@/lib/userForm";
import {
  GENDERS,
  type FieldErrors,
  type User,
  type UserField,
  type UserFormValues,
  type UserInput,
} from "@/types/user";
import { Alert } from "./ui/Alert";
import { Button } from "./ui/Button";
import { SelectField, TextField } from "./ui/FormField";

const FIELD_ORDER: UserField[] = ["first_name", "last_name", "email", "gender", "telephone", "age"];

const GENDER_OPTIONS = GENDERS.map((gender) => ({
  value: gender,
  label: gender.charAt(0).toUpperCase() + gender.slice(1),
}));

interface UserFormProps {
  /** Pass a user to edit it; leave empty to create a new one. */
  user?: User;
  /** Saves the user. Throws ApiError on failure (422 errors are shown next to the fields). */
  onSubmit: (input: UserInput) => Promise<void>;
  onCancel: () => void;
}

export function UserForm({ user, onSubmit, onCancel }: UserFormProps) {
  const formId = useId();
  const [initialValues] = useState<UserFormValues>(() => (user ? toFormValues(user) : EMPTY_FORM));
  const [values, setValues] = useState<UserFormValues>(initialValues);
  const [touched, setTouched] = useState<Partial<Record<UserField, boolean>>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Client errors are derived from the current values, so they are always in sync.
  const clientErrors = validateUser(values);

  // Show a field's error once the user has left the field or tried to submit.
  // A server error (e.g. "email already registered") wins until the field is edited.
  function errorFor(field: UserField): string | undefined {
    if (serverErrors[field]) return serverErrors[field];
    return touched[field] || submitAttempted ? clientErrors[field] : undefined;
  }

  function fieldId(field: UserField): string {
    return `${formId}-${field}`;
  }

  function setField(field: UserField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setServerErrors((current) => ({ ...current, [field]: undefined }));
  }

  // Telephone input mask: re-format on every change and keep the cursor next to the same digit.
  function handleTelephoneChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const caret = input.selectionStart ?? input.value.length;
    const formatted = formatPhone(input.value);
    const nextCaret = caretAfterFormat(input.value.slice(0, caret), formatted);

    setField("telephone", formatted);
    requestAnimationFrame(() => {
      if (document.activeElement === input) input.setSelectionRange(nextCaret, nextCaret);
    });
  }

  function fieldProps(field: UserField) {
    return {
      id: fieldId(field),
      name: field,
      value: values[field],
      error: errorFor(field),
      // Only flag a field after it was actually edited; leaving an untouched empty field
      // (e.g. clicking Cancel) should not show errors.
      onBlur: () => {
        if (values[field] !== initialValues[field]) {
          setTouched((current) => ({ ...current, [field]: true }));
        }
      },
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitAttempted(true);
    setFormError(null);

    const firstInvalid = FIELD_ORDER.find((field) => clientErrors[field]);
    if (firstInvalid) {
      document.getElementById(fieldId(firstInvalid))?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(toUserInput(values));
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
        setServerErrors(err.fieldErrors);
        const firstServerError = FIELD_ORDER.find((field) => err.fieldErrors[field]);
        if (firstServerError) document.getElementById(fieldId(firstServerError))?.focus();
      } else {
        setFormError(err instanceof Error ? err.message : "Could not save the user. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      {formError && <Alert>{formError}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          {...fieldProps("first_name")}
          label="First name"
          required
          autoComplete="given-name"
          maxLength={100}
          onChange={(e) => setField("first_name", e.target.value)}
        />
        <TextField
          {...fieldProps("last_name")}
          label="Last name"
          required
          autoComplete="family-name"
          maxLength={100}
          onChange={(e) => setField("last_name", e.target.value)}
        />
      </div>

      <TextField
        {...fieldProps("email")}
        label="Email"
        required
        type="email"
        autoComplete="email"
        placeholder="name@example.com"
        onChange={(e) => setField("email", e.target.value)}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          {...fieldProps("gender")}
          label="Gender"
          required
          placeholder="Select…"
          options={GENDER_OPTIONS}
          onChange={(e) => setField("gender", e.target.value)}
        />
        <TextField
          {...fieldProps("age")}
          label="Age"
          required
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_AGE}
          step={1}
          onChange={(e) => setField("age", e.target.value)}
        />
      </div>

      <TextField
        {...fieldProps("telephone")}
        label="Telephone"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        placeholder="+44 770 090 0123"
        hint="Include the country code, e.g. +44 or +92."
        onChange={handleTelephoneChange}
      />

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {user ? "Save changes" : "Create user"}
        </Button>
      </div>
    </form>
  );
}
