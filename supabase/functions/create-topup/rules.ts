// create-topup rules: check the amount and build what we send to PayMongo. Pure code, easy to test.

export const MIN_CENTAVOS = 2000; // PayMongo's own smallest payment is about 20 pesos.

export function readInput(body: unknown): { ok: true; amountCentavos: number } | { ok: false; code: string; message: string } {
  const n = (body as { amount_centavos?: unknown } | null)?.amount_centavos;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < MIN_CENTAVOS) {
    return { ok: false, code: 'amount_out_of_range', message: 'Enter a whole amount in pesos, at least ₱20.' };
  }
  return { ok: true, amountCentavos: n };
}

export function checkoutBody(input: { amountCentavos: number; attemptId: string; successUrl: string; cancelUrl: string }) {
  return {
    data: {
      attributes: {
        line_items: [{ currency: 'PHP', amount: input.amountCentavos, name: 'Handhop wallet top-up', quantity: 1 }],
        payment_method_types: ['gcash', 'paymaya', 'card'],
        description: 'Handhop wallet top-up',
        reference_number: input.attemptId,
        metadata: { attempt_id: input.attemptId },
        send_email_receipt: false,
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
      },
    },
  };
}

export function authHeader(secretKey: string): string {
  return 'Basic ' + btoa(`${secretKey}:`);
}
