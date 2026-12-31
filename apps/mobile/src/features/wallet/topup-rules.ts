// The top-up form rules. Pure, so they are easy to test.
import { copy } from '@/lib/copy';
import { formatPesos, parsePesos } from '@/lib/money';

export type TopupInput = { amountText: string; reference: string; min: number; max: number };
export type TopupChecked = { ok: true; centavos: number; reference: string } | { ok: false; error: string };

/** Checks what the Specialist typed before anything is sent. The database checks again. */
export function validateTopup({ amountText, reference, min, max }: TopupInput): TopupChecked {
  const centavos = parsePesos(amountText);
  if (centavos === null) return { ok: false, error: copy.specialist.wallet.amountBad };
  if (centavos < min || centavos > max) {
    return { ok: false, error: copy.specialist.wallet.amountRange(formatPesos(min), formatPesos(max)) };
  }
  const ref = reference.trim();
  if (ref.length < 4 || ref.length > 40 || !/^[A-Za-z0-9 -]+$/.test(ref)) {
    return { ok: false, error: copy.specialist.wallet.referenceBad };
  }
  return { ok: true, centavos, reference: ref };
}

/** Online top-up only needs the amount (PayMongo takes at least 20 pesos). */
export function validateOnlineAmount(amountText: string, min: number, max: number): { ok: true; centavos: number } | { ok: false; error: string } {
  const centavos = parsePesos(amountText);
  if (centavos === null) return { ok: false, error: copy.specialist.wallet.amountBad };
  const lo = Math.max(min, 2000);
  if (centavos < lo || centavos > max) {
    return { ok: false, error: copy.specialist.wallet.amountRange(formatPesos(lo), formatPesos(max)) };
  }
  return { ok: true, centavos };
}
