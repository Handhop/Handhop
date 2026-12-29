import { formatLocal, toE164 } from '@/lib/phone';

describe('toE164', () => {
  it('accepts the ways people type a Philippine mobile number', () => {
    expect(toE164('09171234567')).toBe('+639171234567');
    expect(toE164('0917 123 4567')).toBe('+639171234567');
    expect(toE164('9171234567')).toBe('+639171234567');
    expect(toE164('639171234567')).toBe('+639171234567');
    expect(toE164('+63 917 123 4567')).toBe('+639171234567');
    expect(toE164('(0917) 123-4567')).toBe('+639171234567');
  });

  it('rejects numbers that are not Philippine mobile numbers', () => {
    expect(toE164('')).toBeNull();
    expect(toE164('12345')).toBeNull();
    expect(toE164('0817123456')).toBeNull(); // too short
    expect(toE164('08171234567')).toBeNull(); // does not start with 9
    expect(toE164('+14155550123')).toBeNull(); // another country
    expect(toE164('abcdefghijk')).toBeNull();
  });
});

describe('formatLocal', () => {
  it('shows a readable local number', () => {
    expect(formatLocal('+639171234567')).toBe('0917 123 4567');
  });

  it('leaves anything else alone', () => {
    expect(formatLocal('hello')).toBe('hello');
  });
});
