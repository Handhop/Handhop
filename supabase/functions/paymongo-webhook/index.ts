// paymongo-webhook: PayMongo calls this when a payment is paid. It checks PayMongo's signature,
// then asks the database to add the money (once). Public address: deploy with --no-verify-jwt.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { readEvent, verifySignature } from './rules.ts';

const reply = (status: number, body: Record<string, unknown> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return reply(405, { code: 'not_allowed' });

  const rawBody = await req.text();
  const { livemode, event } = readEvent(rawBody);

  const ok = await verifySignature({
    header: req.headers.get('Paymongo-Signature'),
    rawBody,
    secret: Deno.env.get('PAYMONGO_WEBHOOK_SECRET') ?? '',
    livemode,
    nowSeconds: Math.floor(Date.now() / 1000),
  });
  if (!ok) return reply(400, { code: 'bad_signature' });

  if (event.kind === 'ignore') return reply(200, { handled: false });
  if (event.kind === 'bad') return reply(400, { code: 'bad_event' });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data, error } = await admin.rpc('confirm_paymongo_topup', {
    p_attempt_id: event.attemptId,
    p_payment_id: event.paymentId,
    p_amount_centavos: event.amountCentavos,
  });
  if (error) {
    console.error('confirm_paymongo_topup failed:', error.message);
    // A mismatch or unknown attempt will never succeed on a retry, so answer 200 and keep the log line.
    // A database outage is worth a retry, so answer 500 and PayMongo sends it again.
    const kind = /^(not_found|amount_mismatch|bad_payment):/.exec(error.message)?.[1];
    if (kind) {
      // Write it on the Admin's "needs attention" list so a person looks at it.
      const { error: e2 } = await admin.rpc('record_payment_problem', {
        p_attempt: event.attemptId, p_payment: event.paymentId, p_kind: kind, p_detail: error.message,
      });
      if (e2) console.error('record_payment_problem failed:', e2.message);
    }
    return reply(kind ? 200 : 500, { handled: false });
  }
  return reply(200, { handled: true, added: data === true });
});
