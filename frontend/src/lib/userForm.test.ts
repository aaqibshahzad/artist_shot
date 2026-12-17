import { describe, expect, it } from "vitest";
import type { User, UserFormValues } from "@/types/user";
import { EMPTY_FORM, toFormValues, toUserInput, validateUser } from "./userForm";

const VALID: UserFormValues = {
  first_name: "John",
  last_name: "Doe",
  email: "john.doe@example.com",
  gender: "male",
  telephone: "+44 770 090 0123",
  age: "28",
};

const withValues = (changes: Partial<UserFormValues>): UserFormValues => ({ ...VALID, ...changes });

describe("validateUser", () => {
  it("accepts a valid user", () => {
    expect(validateUser(VALID)).toEqual({});
  });

  it("requires every field except telephone", () => {
    const errors = validateUser(EMPTY_FORM);

    expect(Object.keys(errors).sort()).toEqual(["age", "email", "first_name", "gender", "last_name"]);
    expect(errors.telephone).toBeUndefined();
  });

  it("treats whitespace-only names as empty", () => {
    expect(validateUser(withValues({ first_name: "   " })).first_name).toBe("First name is required.");
  });

  it("limits names to 100 characters, like the database column", () => {
    expect(validateUser(withValues({ last_name: "a".repeat(100) })).last_name).toBeUndefined();
    expect(validateUser(withValues({ last_name: "a".repeat(101) })).last_name).toBeDefined();
  });

  it.each(["not-an-email", "john@", "@example.com", "john doe@example.com", "john@example"])(
    "rejects the invalid email %s",
    (email) => {
      expect(validateUser(withValues({ email })).email).toBe("Enter a valid email address.");
    },
  );

  it("only accepts the genders the API allows", () => {
    expect(validateUser(withValues({ gender: "other" })).gender).toBeUndefined();
    expect(validateUser(withValues({ gender: "" })).gender).toBe("Select a gender.");
  });

  it.each([
    ["0", true],
    ["150", true],
    ["151", false],
    ["-1", false],
    ["28.5", false],
    ["abc", false],
  ])("age %s is valid: %s", (age, valid) => {
    expect(validateUser(withValues({ age })).age === undefined).toBe(valid);
  });

  it("allows an empty telephone because it is optional", () => {
    expect(validateUser(withValues({ telephone: "" })).telephone).toBeUndefined();
  });

  it("requires 7 to 15 digits in a telephone number", () => {
    expect(validateUser(withValues({ telephone: "+44 123 4" })).telephone).toBeDefined(); // 6 digits
    expect(validateUser(withValues({ telephone: "+44 123 45" })).telephone).toBeUndefined(); // 7 digits
    expect(validateUser(withValues({ telephone: "+" })).telephone).toBeDefined(); // no digits
  });
});

describe("toUserInput", () => {
  it("trims text, turns age into a number and keeps the telephone", () => {
    const input = toUserInput(withValues({ first_name: "  John ", email: " john.doe@example.com ", age: "28" }));

    expect(input).toEqual({
      first_name: "John",
      last_name: "Doe",
      email: "john.doe@example.com",
      gender: "male",
      telephone: "+44 770 090 0123",
      age: 28,
    });
  });

  it("sends an empty telephone as null", () => {
    expect(toUserInput(withValues({ telephone: "  " })).telephone).toBeNull();
  });
});

describe("toFormValues", () => {
  const user: User = {
    id: 1,
    first_name: "Jane",
    last_name: "Smith",
    email: "jane@example.com",
    gender: "female",
    telephone: "+447700900123",
    age: 41,
    created_at: null,
    updated_at: null,
  };

  it("fills the form from a user, with age as text and the telephone formatted", () => {
    expect(toFormValues(user)).toEqual({
      first_name: "Jane",
      last_name: "Smith",
      email: "jane@example.com",
      gender: "female",
      telephone: "+44 770 090 0123",
      age: "41",
    });
  });

  it("shows a missing telephone as an empty field", () => {
    expect(toFormValues({ ...user, telephone: null }).telephone).toBe("");
  });

  it("round-trips: a user loaded into the form and saved unchanged passes validation", () => {
    const values = toFormValues(user);

    expect(validateUser(values)).toEqual({});
    expect(toUserInput(values).age).toBe(41);
  });
});
