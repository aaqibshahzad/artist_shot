/**
 * International telephone input mask.
 *
 *   "447700900123"    -> "447 700 900 123"
 *   "+447700900123"   -> "+44 770 090 0123"
 *   "+923001234567"   -> "+92 300 123 4567"
 *   "+12025550143"    -> "+1 202 555 0143"
 *
 * Only digits and one leading "+" are kept. Numbers are limited to 15 digits (the E.164 maximum).
 */

export const PHONE_MIN_DIGITS = 7;
export const PHONE_MAX_DIGITS = 15;

// ITU country codes are 1, 2 or 3 digits long, and no code is a prefix of another.
// Codes starting with 1 or 7 are one digit; the two-digit codes are listed here; all others have three.
const TWO_DIGIT_COUNTRY_CODES = new Set([
  "20", "27", "30", "31", "32", "33", "34", "36", "39", "40", "41", "43", "44", "45", "46", "47",
  "48", "49", "51", "52", "53", "54", "55", "56", "57", "58", "60", "61", "62", "63", "64", "65",
  "66", "81", "82", "84", "86", "90", "91", "92", "93", "94", "95", "98",
]);

function countryCodeLength(digits: string): number {
  if (digits.startsWith("1") || digits.startsWith("7")) return 1;
  if (TWO_DIGIT_COUNTRY_CODES.has(digits.slice(0, 2))) return 2;
  return 3;
}

/** Splits digits into blocks of 3, making the last block 4 instead of leaving a single digit: 3-3-4. */
function groupDigits(digits: string): string {
  const groups: string[] = [];
  let rest = digits;

  while (rest.length > 4) {
    groups.push(rest.slice(0, 3));
    rest = rest.slice(3);
  }
  if (rest) groups.push(rest);

  return groups.join(" ");
}

/** Formats whatever the user typed or pasted into the masked form. */
export function formatPhone(raw: string): string {
  const hasPlus = startsWithPlus(raw);
  const digits = raw.replace(/\D/g, "").slice(0, PHONE_MAX_DIGITS);

  if (!hasPlus) {
    return groupDigits(digits);
  }
  if (digits === "") {
    return "+";
  }

  const codeLength = countryCodeLength(digits);
  const code = digits.slice(0, codeLength);
  const national = digits.slice(codeLength);

  return national ? `+${code} ${groupDigits(national)}` : `+${code}`;
}

/** True when a "+" comes before the first digit, e.g. "+44..." or a pasted "Tel: +44...". */
function startsWithPlus(value: string): boolean {
  return /^[^\d+]*\+/.test(value);
}

export function countPhoneDigits(value: string): number {
  return value.replace(/\D/g, "").length;
}

/** Counts the characters that survive formatting (digits and a leading "+"). */
function countKeptChars(value: string): number {
  return countPhoneDigits(value) + (startsWithPlus(value) ? 1 : 0);
}

/**
 * Where to put the cursor after re-formatting, so it stays after the same digit
 * the user was typing next to (instead of jumping to the end).
 */
export function caretAfterFormat(rawBeforeCaret: string, formatted: string): number {
  const keep = countKeptChars(rawBeforeCaret);
  let seen = 0;

  for (let i = 0; i < formatted.length; i++) {
    if (seen === keep) return i;
    if (/[\d+]/.test(formatted[i])) seen++;
  }
  return formatted.length;
}
