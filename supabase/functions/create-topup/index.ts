// create-topup: a Specialist asks to top up. The database checks who they are and the amount,
// we ask PayMongo for a payment page, and send back the link. The PayMongo key stays here.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { authHeader, checkoutBody, readInput } from './rules.ts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ code: 'not_allowed', message: "You can't do that." }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: userData } = await asUser.auth.getUser();
  if (!userData?.user) return json({ code: 'not_allowed', message: "You can't do that." }, 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ code: 'bad_request', message: 'Something went wrong. Try again.' }, 400);
  }
  const input = readInput(body);
  if (!input.ok) return json({ code: input.code, message: input.message }, 400);

  // The database checks: approved Specialist, amount range, and no more than 3 waiting.
  const { data: attemptId, error } = await asUser.rpc('start_paymongo_topup', { p_amount_centavos: input.amountCentavos });
  if (error || !attemptId) {
    const m = /^([a-z_]+): (.+)$/s.exec(error?.message ?? '');
    return json({ code: m?.[1] ?? 'not_allowed', message: m?.[2] ?? "You can't do that." }, 400);
  }

  const secretKey = Deno.env.get('PAYMONGO_SECRET_KEY');
  const back = Deno.env.get('TOPUP_RETURN_URL') ?? 'https://handhop.app/topup/done';
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const fail = async () => {
    await admin.from('topup_attempts').update({ state: 'failed', review_note: 'Payment page could not start' }).eq('id', attemptId);
    return json({ code: 'payment_unavailable', message: 'Online payment is not available right now. Please try again.' }, 502);
  };
  if (!secretKey) return await fail();

  try {
    const res = await fetch('https://api.paymongo.com/v1/checkout_sessions', {
      method: 'POST',
      headers: { Authorization: authHeader(secretKey), 'Content-Type': 'application/json', Accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify(checkoutBody({ amountCentavos: input.amountCentavos, attemptId, successUrl: back, cancelUrl: back })),
    });
    const out = await res.json();
    const checkoutUrl = out?.data?.attributes?.checkout_url;
    const sessionId = out?.data?.id;
    if (!res.ok || !checkoutUrl || !sessionId) {
      console.error('PayMongo checkout failed:', res.status, JSON.stringify(out?.errors ?? out).slice(0, 300));
      return await fail();
    }
    await admin.from('topup_attempts').update({ provider_ref: sessionId }).eq('id', attemptId);
    return json({ checkout_url: checkoutUrl, attempt_id: attemptId });
  } catch (e) {
    console.error('PayMongo request error:', e);
    return await fail();
  }
});
