// The wallet calls. The form rules live in topup-rules.ts.
import { copy } from '@/lib/copy';
import { plainError, uploadIdPhoto } from '@/lib/specialist';
import { supabase } from '@/lib/supabase';

export type WalletEntry = { id: string; kind: 'top_up' | 'fee' | 'refund' | 'fix'; amount_centavos: number; created_at: string };
export type TopupRequest = {
  id: string; amount_centavos: number; reference_number: string | null;
  state: 'created' | 'paid' | 'failed'; method: 'manual' | 'paymongo'; review_note: string | null; created_at: string;
};
export type WalletData = {
  balance: number; entries: WalletEntry[]; requests: TopupRequest[];
  payTo: string; min: number; max: number;
};

export async function loadWallet(userId: string): Promise<WalletData> {
  const [bal, entries, requests, settings] = await Promise.all([
    supabase.from('wallet_balances').select('balance_centavos').eq('specialist_id', userId).maybeSingle(),
    supabase.from('wallet_entries').select('id, kind, amount_centavos, created_at')
      .eq('specialist_id', userId).order('created_at', { ascending: false }).limit(30),
    supabase.from('topup_attempts').select('id, amount_centavos, reference_number, state, method, review_note, created_at')
      .eq('specialist_id', userId).order('created_at', { ascending: false }).limit(10),
    supabase.from('settings').select('key, value').in('key', ['topup_min_centavos', 'topup_max_centavos', 'topup_pay_to']),
  ]);
  if (entries.error || requests.error || bal.error || settings.error) throw new Error(copy.specialist.wallet.loadFailed);
  const s = new Map((settings.data ?? []).map((r) => [r.key, r.value as unknown]));
  return {
    balance: bal.data?.balance_centavos ?? 0,
    entries: (entries.data ?? []) as WalletEntry[],
    requests: (requests.data ?? []) as TopupRequest[],
    payTo: typeof s.get('topup_pay_to') === 'string' ? (s.get('topup_pay_to') as string) : '',
    min: Number(s.get('topup_min_centavos') ?? 10000),
    max: Number(s.get('topup_max_centavos') ?? 500000),
  };
}

/** Returns null when it worked, or a plain sentence when it did not. */
export async function sendTopup(
  centavos: number,
  reference: string,
  photo: { uri: string; width: number; height: number } | null,
): Promise<string | null> {
  let proofPath: string | null = null;
  if (photo) {
    try {
      proofPath = await uploadIdPhoto(photo, 'topup-proofs');
    } catch (e) {
      return e instanceof Error ? e.message : copy.errors.generic;
    }
  }
  const { error } = await supabase.rpc('request_topup', {
    p_amount_centavos: centavos, p_reference: reference, p_proof_path: proofPath,
  });
  return error ? plainError(error.message) : null;
}

export async function cancelTopup(id: string): Promise<string | null> {
  const { error } = await supabase.rpc('cancel_topup', { p_id: id });
  return error ? plainError(error.message) : null;
}

/** Asks the server for a PayMongo payment page. Returns the link, or a plain sentence when it did not work. */
export async function startOnlineTopup(centavos: number): Promise<{ url: string } | { error: string }> {
  const { data, error } = await supabase.functions.invoke('create-topup', { body: { amount_centavos: centavos } });
  if (error) {
    // The server sends { message } with a plain sentence. Show that when we can read it.
    try {
      const body = await (error as { context?: Response }).context?.json();
      if (body?.message) return { error: String(body.message) };
    } catch {
      // fall through to the generic sentence
    }
    return { error: copy.errors.generic };
  }
  return data?.checkout_url ? { url: String(data.checkout_url) } : { error: copy.errors.generic };
}
