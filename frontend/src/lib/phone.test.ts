import { describe, expect, it } from "vitest";
import { caretAfterFormat, countPhoneDigits, formatPhone, PHONE_MAX_DIGITS } from "./phone";

describe("formatPhone", () => {
  it.each([
    ["+447700900123", "+44 770 090 0123"], // UK: 2-digit country code
    ["+923001234567", "+92 300 123 4567"], // Pakistan: 2-digit country code
    ["+12025550143", "+1 202 555 0143"], // US/Canada: 1-digit country code
    ["+79161234567", "+7 916 123 4567"], // Russia: 1-digit country code
    ["+971501234567", "+971 501 234 567"], // UAE: 3-digit country code
  ])("groups %s by country code as %s", (input, expected) => {
    expect(formatPhone(input)).toBe(expected);
  });

  it("groups a number without + in blocks of three", () => {
    expect(formatPhone("07700900123")).toBe("077 009 001 23");
  });

  it("makes the last block four digits instead of leaving one alone", () => {
    expect(formatPhone("+441234567890")).toBe("+44 123 456 7890");
  });

  it("re-formats a number that already has spaces, dashes or brackets", () => {
    expect(formatPhone("+44 7915 786882")).toBe("+44 791 578 6882");
    expect(formatPhone("+44 (0) 77-00")).toBe("+44 077 00");
  });

  it("ignores letters and other characters", () => {
    expect(formatPhone("+92abc300-xyz")).toBe("+92 300");
  });

  it("keeps a + that comes before the first digit, e.g. a pasted 'Tel: +44...'", () => {
    expect(formatPhone("Tel: +44 7700 900123")).toBe("+44 770 090 0123");
  });

  it("drops a + that appears after digits", () => {
    expect(formatPhone("44+7700")).toBe("447 700");
  });

  it("stops at the E.164 maximum of 15 digits", () => {
    const formatted = formatPhone("+923001234567999888");
    expect(countPhoneDigits(formatted)).toBe(PHONE_MAX_DIGITS);
    expect(formatted).toBe("+92 300 123 456 7999");
  });

  it("handles a partly typed number", () => {
    expect(formatPhone("")).toBe("");
    expect(formatPhone("+")).toBe("+");
    expect(formatPhone("+4")).toBe("+4");
    expect(formatPhone("+44")).toBe("+44");
    expect(formatPhone("+447")).toBe("+44 7");
  });

  it("gives the same result when applied twice", () => {
    const once = formatPhone("+923001234567");
    expect(formatPhone(once)).toBe(once);
  });
});

describe("caretAfterFormat", () => {
  it("keeps the cursor right after the digit that was typed in the middle", () => {
    // The user had "+44 770 090 0123" and typed "9" after "+44 77".
    const raw = "+44 7790 090 0123";
    const formatted = formatPhone(raw); // "+44 779 009 001 23"
    const caret = caretAfterFormat(raw.slice(0, 7), formatted);

    expect(formatted.slice(0, caret)).toBe("+44 779");
  });

  it("puts the cursor at the end when typing at the end", () => {
    const raw = "+4477009";
    const formatted = formatPhone(raw);

    expect(caretAfterFormat(raw, formatted)).toBe(formatted.length);
  });

  it("puts the cursor at the start when nothing is before it", () => {
    expect(caretAfterFormat("", formatPhone("+447700"))).toBe(0);
  });
});
