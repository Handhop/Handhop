import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findPaid, secretMatches } from './rules.ts';

const session = (payments: unknown) => ({ data: { attributes: { payments } } });

test('finds a paid payment', () => {
  assert.deepEqual(findPaid(session([{ id: 'pay_1', attributes: { status: 'paid', amount: 10000 } }])),
    { paymentId: 'pay_1', amountCentavos: 10000 });
});
test('ignores unpaid, empty or strange answers', () => {
  assert.equal(findPaid(session([{ id: 'pay_1', attributes: { status: 'pending', amount: 10000 } }])), null);
  assert.equal(findPaid(session([])), null);
  assert.equal(findPaid(session(undefined)), null);
  assert.equal(findPaid(null), null);
  assert.equal(findPaid(session([{ id: 'pay_1', attributes: { status: 'paid', amount: '100' } }])), null);
});
test('takes the paid one when several payments exist', () => {
  const out = findPaid(session([
    { id: 'pay_a', attributes: { status: 'failed', amount: 10000 } },
    { id: 'pay_b', attributes: { status: 'paid', amount: 10000 } },
  ]));
  assert.equal(out?.paymentId, 'pay_b');
});
test('secret compare', () => {
  assert.equal(secretMatches('abc', 'abc'), true);
  assert.equal(secretMatches('abd', 'abc'), false);
  assert.equal(secretMatches('abcd', 'abc'), false);
  assert.equal(secretMatches(null, 'abc'), false);
  assert.equal(secretMatches('', ''), false);
});
