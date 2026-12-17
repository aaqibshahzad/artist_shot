import { countPhoneDigits, formatPhone, PHONE_MAX_DIGITS, PHONE_MIN_DIGITS } from "./phone";
import { GENDERS, type FieldErrors, type User, type UserFormValues, type UserInput } from "@/types/user";

// The same rules as the backend (UserModel::$validationRules), so most mistakes are caught
// before a request is sent. The server still validates everything; it is the source of truth
// (for example, only the server can tell whether an email is already registered).
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WHOLE_NUMBER_PATTERN = /^\d+$/;

export const MAX_AGE = 150;

export const EMPTY_FORM: UserFormValues = {
  first_name: "",
  last_name: "",
  email: "",
  gender: "",
  telephone: "",
  age: "",
};

/** Fills the form from an existing user (edit mode). */
export function toFormValues(user: User): UserFormValues {
  return {
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    gender: user.gender,
    telephone: formatPhone(user.telephone ?? ""),
    age: String(user.age),
  };
}

/** Converts the form's text values into the shape the API expects. Call only after validation passes. */
export function toUserInput(values: UserFormValues): UserInput {
  const telephone = values.telephone.trim();

  return {
    first_name: values.first_name.trim(),
    last_name: values.last_name.trim(),
    email: values.email.trim(),
    gender: values.gender as UserInput["gender"],
    telephone: telephone === "" ? null : telephone,
    age: Number(values.age),
  };
}

/** Returns one message per invalid field; an empty object means the form is valid. */
export function validateUser(values: UserFormValues): FieldErrors {
  const errors: FieldErrors = {};

  const firstName = values.first_name.trim();
  if (firstName === "") {
    errors.first_name = "First name is required.";
  } else if (firstName.length > 100) {
    errors.first_name = "First name must be 100 characters or fewer.";
  }

  const lastName = values.last_name.trim();
  if (lastName === "") {
    errors.last_name = "Last name is required.";
  } else if (lastName.length > 100) {
    errors.last_name = "Last name must be 100 characters or fewer.";
  }

  const email = values.email.trim();
  if (email === "") {
    errors.email = "Email is required.";
  } else if (!EMAIL_PATTERN.test(email) || email.length > 191) {
    errors.email = "Enter a valid email address.";
  }

  if (!GENDERS.includes(values.gender as (typeof GENDERS)[number])) {
    errors.gender = "Select a gender.";
  }

  const telephone = values.telephone.trim();
  if (telephone !== "") {
    const digits = countPhoneDigits(telephone);
    if (digits < PHONE_MIN_DIGITS || digits > PHONE_MAX_DIGITS) {
      errors.telephone = `Enter ${PHONE_MIN_DIGITS}–${PHONE_MAX_DIGITS} digits, starting with + and the country code.`;
    }
  }

  const age = values.age.trim();
  if (age === "") {
    errors.age = "Age is required.";
  } else if (!WHOLE_NUMBER_PATTERN.test(age) || Number(age) > MAX_AGE) {
    errors.age = `Age must be a whole number from 0 to ${MAX_AGE}.`;
  }

  return errors;
}
