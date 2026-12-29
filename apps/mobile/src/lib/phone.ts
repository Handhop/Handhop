// Philippine mobile numbers. People type 09171234567, 9171234567 or +639171234567.
// The database wants one format: +639171234567 (E.164).

/** Returns "+639171234567", or null if the text is not a valid Philippine mobile number. */
export function toE164(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, '');
  let national: string;
  if (/^\+63\d{10}$/.test(digits)) national = digits.slice(3);
  else if (/^63\d{10}$/.test(digits)) national = digits.slice(2);
  else if (/^0\d{10}$/.test(digits)) national = digits.slice(1);
  else if (/^\d{10}$/.test(digits)) national = digits;
  else return null;

  // Mobile numbers start with 9 after the country code.
  if (!national.startsWith('9')) return null;
  return `+63${national}`;
}

/** "+639171234567" -> "0917 123 4567" for showing on screen. */
export function formatLocal(e164: string): string {
  const m = e164.match(/^\+63(9\d{2})(\d{3})(\d{4})$/);
  return m ? `0${m[1]} ${m[2]} ${m[3]}` : e164;
}
