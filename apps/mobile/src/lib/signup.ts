// Checks the sign-up form before anything is sent. Plain sentences come from copy.ts.

import { copy } from '@/lib/copy';
import { toE164 } from '@/lib/phone';

export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export type SignUpForm = { firstName: string; lastName: string; email: string; phone: string };
export type SignUpValid = { firstName: string; lastName: string; email: string; phoneE164: string };

/** Returns the cleaned details, or one sentence saying what to fix first. */
export function validateSignUp(form: SignUpForm): { ok: true; value: SignUpValid } | { ok: false; error: string } {
  const firstName = form.firstName.trim();
  const lastName = form.lastName.trim();
  const email = form.email.trim().toLowerCase();
  if (firstName.length < 1) return { ok: false, error: copy.signUp.badFirst };
  if (lastName.length < 1) return { ok: false, error: copy.signUp.badLast };
  if (!EMAIL_PATTERN.test(email)) return { ok: false, error: copy.signUp.badEmail };
  const phoneE164 = toE164(form.phone);
  if (!phoneE164) return { ok: false, error: copy.signUp.badPhone };
  return { ok: true, value: { firstName, lastName, email, phoneE164 } };
}

/** For "Edit details" on the Account screen. */
export function validateDetails(
  fullName: string,
  email: string,
): { ok: true; fullName: string; email: string } | { ok: false; error: string } {
  const name = fullName.trim().replace(/\s+/g, ' ');
  const mail = email.trim().toLowerCase();
  if (name.length < 2) return { ok: false, error: copy.account.badName };
  if (!EMAIL_PATTERN.test(mail)) return { ok: false, error: copy.account.badEmail };
  return { ok: true, fullName: name, email: mail };
}
