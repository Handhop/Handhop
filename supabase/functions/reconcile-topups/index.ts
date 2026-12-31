// reconcile-topups: a safety net. Runs every few minutes (see docs/environments.md).
// It asks PayMongo about online top-ups still "waiting", adds the money for paid ones
// (the same safe call the webhook uses), then expires the very old ones.
// Public address (deploy with --no-verify-jwt) but needs the secret in the x-cron-secret header.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { authHeader } from '../create-topup/rules.ts';
import { findPaid, secretMatches } from './rules.ts';

const reply = (status: number, body: Record<string, unknown> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return reply(405);
  if (!secretMatches(req.headers.get('x-cron-secret'), Deno.env.get('CRON_SECRET') ?? '')) return reply(401);

  const key = Deno.env.get('PAYMONGO_SECRET_KEY');
  if (!key) return reply(500, { code: 'not_ready' });
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const { data: waiting, error } = await admin.rpc('waiting_online_topups', { p_older_than_minutes: 3 });
  if (error) {
    console.error('waiting_online_topups failed:', error.message);
    return reply(500);
  }

  let added = 0;
  let checked = 0;
  for (const t of waiting ?? []) {
    checked++;
    try {
      const res = await fetch(`https://api.paymongo.com/v1/checkout_sessions/${encodeURIComponent(t.provider_ref)}`, {
        headers: { Authorization: authHeader(key), Accept: 'application/json' },
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) continue;
      const paid = findPaid(await res.json());
      if (!paid) continue;
      const { data, error: e } = await admin.rpc('confirm_paymongo_topup', {
        p_attempt_id: t.id,
        p_payment_id: paid.paymentId,
        p_amount_centavos: paid.amountCentavos,
      });
      if (e) {
        console.error('reconcile confirm failed:', e.message);
        if (/^(amount_mismatch|bad_payment):/.test(e.message)) {
          await admin.rpc('record_payment_problem', {
            p_attempt: t.id, p_payment: paid.paymentId, p_kind: e.message.split(':')[0], p_detail: e.message,
          });
        }
      } else if (data === true) added++;
    } catch (e) {
      console.error('reconcile check failed:', e);
    }
  }

  const { data: expired } = await admin.rpc('expire_old_topups');
  return reply(200, { checked, added, expired: expired ?? 0 });
});
