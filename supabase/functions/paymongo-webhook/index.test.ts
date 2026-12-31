// T048: the webhook refuses a bad signature, ignores other events, and reads a paid event.
// Runs with Deno (`deno test`) and with Node 22 (`node --experimental-strip-types --test`).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEvent, sign, verifySignature } from './rules.ts';

const SECRET = 'whsk_test_secret';
const ATTEMPT = 'a1b2c3d4-0000-4000-8000-000000000001';
const paid = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    data: {
      attributes: {
        type: 'checkout_session.payment.paid',
        livemode: false,
        data: {
          attributes: {
            metadata: { attempt_id: ATTEMPT },
            payments: [{ id: 'pay_abc', attributes: { amount: 20000 } }],
            ...over,
          },
        },
      },
    },
  });

test('a correct signature passes', async () => {
  const body = paid();
  const t = '1700000000';
  const header = `t=${t},te=${await sign(SECRET, t, body)},li=`;
  assert.equal(await verifySignature({ header, rawBody: body, secret: SECRET, livemode: false, nowSeconds: 1700000005 }), true);
});

test('a wrong signature is refused', async () => {
  const header = `t=1700000000,te=${'0'.repeat(64)},li=`;
  assert.equal(await verifySignature({ header, rawBody: paid(), secret: SECRET, livemode: false, nowSeconds: 1700000005 }), false);
});

test('a changed body is refused', async () => {
  const t = '1700000000';
  const header = `t=${t},te=${await sign(SECRET, t, paid())},li=`;
  const tampered = paid({ payments: [{ id: 'pay_abc', attributes: { amount: 999999 } }] });
  assert.equal(await verifySignature({ header, rawBody: tampered, secret: SECRET, livemode: false, nowSeconds: 1700000005 }), false);
});

test('a missing header or secret is refused', async () => {
  assert.equal(await verifySignature({ header: null, rawBody: paid(), secret: SECRET, livemode: false, nowSeconds: 1 }), false);
  assert.equal(await verifySignature({ header: 't=1,te=ab', rawBody: paid(), secret: '', livemode: false, nowSeconds: 1 }), false);
});

test('an old message is refused', async () => {
  const body = paid();
  const t = '1700000000';
  const header = `t=${t},te=${await sign(SECRET, t, body)},li=`;
  assert.equal(await verifySignature({ header, rawBody: body, secret: SECRET, livemode: false, nowSeconds: 1700009999 }), false);
});

test('a test signature does not pass as a live one', async () => {
  const body = paid();
  const t = '1700000000';
  const header = `t=${t},te=${await sign(SECRET, t, body)},li=`;
  assert.equal(await verifySignature({ header, rawBody: body, secret: SECRET, livemode: true, nowSeconds: 1700000005 }), false);
});

test('a paid event is read', () => {
  assert.deepEqual(readEvent(paid()).event, { kind: 'paid', attemptId: ATTEMPT, paymentId: 'pay_abc', amountCentavos: 20000 });
});

test('other events are ignored', () => {
  const other = JSON.stringify({ data: { attributes: { type: 'payment.failed', livemode: false } } });
  assert.deepEqual(readEvent(other).event, { kind: 'ignore' });
});

test('a broken paid event is bad', () => {
  assert.deepEqual(readEvent(paid({ metadata: {}, reference_number: 'x' })).event, { kind: 'bad' });
  assert.deepEqual(readEvent('not json').event, { kind: 'bad' });
});
