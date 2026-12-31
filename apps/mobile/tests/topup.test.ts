import { validateOnlineAmount, validateTopup } from '@/features/wallet/topup-rules';

const base = { amountText: '500', reference: 'GC-100001', min: 10000, max: 500000 };

describe('validateTopup', () => {
  it('accepts a good amount and reference', () => {
    expect(validateTopup(base)).toEqual({ ok: true, centavos: 50000, reference: 'GC-100001' });
  });
  it('turns pesos with cents into centavos', () => {
    expect(validateTopup({ ...base, amountText: '₱1,250.50' })).toMatchObject({ ok: true, centavos: 125050 });
  });
  it('refuses text that is not an amount', () => {
    expect(validateTopup({ ...base, amountText: 'abc' }).ok).toBe(false);
  });
  it('refuses an amount under the smallest or over the largest', () => {
    expect(validateTopup({ ...base, amountText: '50' }).ok).toBe(false);
    expect(validateTopup({ ...base, amountText: '9000' }).ok).toBe(false);
  });
  it('refuses a short or odd reference', () => {
    expect(validateTopup({ ...base, reference: 'ab' }).ok).toBe(false);
    expect(validateTopup({ ...base, reference: 'GC#1000' }).ok).toBe(false);
  });
  it('trims spaces around the reference', () => {
    expect(validateTopup({ ...base, reference: '  GC-100001 ' })).toMatchObject({ ok: true, reference: 'GC-100001' });
  });
});

describe('validateOnlineAmount', () => {
  it('accepts an amount in range', () => {
    expect(validateOnlineAmount('300', 10000, 500000)).toEqual({ ok: true, centavos: 30000 });
  });
  it('refuses under the smallest, over the largest, or text', () => {
    expect(validateOnlineAmount('50', 10000, 500000).ok).toBe(false);
    expect(validateOnlineAmount('9000', 10000, 500000).ok).toBe(false);
    expect(validateOnlineAmount('abc', 10000, 500000).ok).toBe(false);
  });
  it('never goes under the 20 peso PayMongo minimum', () => {
    expect(validateOnlineAmount('10', 100, 500000).ok).toBe(false);
  });
});
