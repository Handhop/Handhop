// PayMongo webhook rules. Pure code, so it is easy to test.
// index.ts reads the request and the secrets, and asks these functions what to do.

const enc = new TextEncoder();

function toHex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function sameText(a: string, b: string): boolean {
  // Compares every character, so the time taken does not give the answer away.
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function sign(secret: string, timestamp: string, rawBody: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, enc.encode(`${timestamp}.${rawBody}`)));
}

/** Header looks like: t=1496734173,te=<test signature>,li=<live signature>. */
export async function verifySignature(input: {
  header: string | null;
  rawBody: string;
  secret: string;
  livemode: boolean;
  nowSeconds: number;
  toleranceSeconds?: number;
}): Promise<boolean> {
  if (!input.header || !input.secret) return false;
  const parts = Object.fromEntries(
    input.header.split(',').map((p) => {
      const i = p.indexOf('=');
      return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
    }),
  );
  const t = parts['t'];
  const theirs = input.livemode ? parts['li'] : parts['te'];
  if (!t || !theirs || !/^\d+$/.test(t)) return false;
  if (Math.abs(input.nowSeconds - Number(t)) > (input.toleranceSeconds ?? 600)) return false;
  return sameText(await sign(input.secret, t, input.rawBody), theirs);
}

export type PaidEvent =
  | { kind: 'paid'; attemptId: string; paymentId: string; amountCentavos: number }
  | { kind: 'ignore' }
  | { kind: 'bad' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reads a webhook body. Only a paid checkout counts; every other event is ignored with a 200. */
export function readEvent(rawBody: string): { livemode: boolean; event: PaidEvent } {
  try {
    const body = JSON.parse(rawBody);
    const attrs = body?.data?.attributes;
    const livemode = attrs?.livemode === true;
    if (attrs?.type !== 'checkout_session.payment.paid') return { livemode, event: { kind: 'ignore' } };
    const session = attrs?.data?.attributes;
    const attemptId = String(session?.metadata?.attempt_id ?? session?.reference_number ?? '');
    const payment = session?.payments?.[0];
    const paymentId = String(payment?.id ?? '');
    const amount = Number(payment?.attributes?.amount);
    if (!UUID.test(attemptId) || !paymentId || !Number.isInteger(amount) || amount <= 0) {
      return { livemode, event: { kind: 'bad' } };
    }
    return { livemode, event: { kind: 'paid', attemptId, paymentId, amountCentavos: amount } };
  } catch {
    return { livemode: false, event: { kind: 'bad' } };
  }
}
