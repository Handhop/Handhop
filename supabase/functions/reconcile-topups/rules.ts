// Pure rules for the catch-up job. No network, so they are easy to test.

export type PaidPayment = { paymentId: string; amountCentavos: number };

/** From PayMongo's "get checkout session" answer: the first payment that is paid, or null. */
export function findPaid(session: unknown): PaidPayment | null {
  const payments = (session as { data?: { attributes?: { payments?: unknown } } })?.data?.attributes?.payments;
  if (!Array.isArray(payments)) return null;
  for (const p of payments) {
    const id = (p as { id?: unknown })?.id;
    const attrs = (p as { attributes?: { status?: unknown; amount?: unknown } })?.attributes;
    if (typeof id === 'string' && id && attrs?.status === 'paid' && Number.isInteger(attrs.amount)) {
      return { paymentId: id, amountCentavos: attrs.amount as number };
    }
  }
  return null;
}

/** Same-length constant-time compare for the shared secret. */
export function secretMatches(given: string | null, expected: string): boolean {
  if (!given || !expected) return false;
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}
