// T137: create-topup refuses a bad amount and builds the PayMongo request.
import test from 'node:test';
import assert from 'node:assert/strict';
import { authHeader, checkoutBody, readInput } from './rules.ts';

test('a good amount passes', () => {
  assert.deepEqual(readInput({ amount_centavos: 30000 }), { ok: true, amountCentavos: 30000 });
});

test('a missing, fractional, text or tiny amount is refused', () => {
  for (const bad of [{}, null, { amount_centavos: 99.5 }, { amount_centavos: '300' }, { amount_centavos: 1999 }, { amount_centavos: -5 }]) {
    const r = readInput(bad);
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.code, 'amount_out_of_range');
  }
});

test('the PayMongo request carries the amount, the attempt id and all three payment types', () => {
  const b = checkoutBody({ amountCentavos: 30000, attemptId: 'abc', successUrl: 'https://x/ok', cancelUrl: 'https://x/no' });
  const a = b.data.attributes;
  assert.equal(a.line_items[0].amount, 30000);
  assert.equal(a.line_items[0].currency, 'PHP');
  assert.equal(a.metadata.attempt_id, 'abc');
  assert.equal(a.reference_number, 'abc');
  assert.deepEqual(a.payment_method_types, ['gcash', 'paymaya', 'card']);
});

test('the key goes in a Basic header with an empty password', () => {
  assert.equal(authHeader('sk_test_x'), 'Basic ' + btoa('sk_test_x:'));
});
