export const GENDERS = ["male", "female", "other"] as const;

export type Gender = (typeof GENDERS)[number];

/** A user as returned by the API. */
export interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  gender: Gender;
  telephone: string | null;
  age: number;
  created_at: string | null;
  updated_at: string | null;
}

/** The fields sent to the API when creating or updating a user. */
export type UserInput = Pick<
  User,
  "first_name" | "last_name" | "email" | "gender" | "telephone" | "age"
>;

export type UserField = keyof UserInput;

/** The form keeps raw text from the inputs; it is converted to UserInput on submit. */
export interface UserFormValues {
  first_name: string;
  last_name: string;
  email: string;
  gender: Gender | "";
  telephone: string;
  age: string;
}

/** One error message per field, e.g. { email: "This email is already registered." } */
export type FieldErrors = Partial<Record<UserField, string>>;
