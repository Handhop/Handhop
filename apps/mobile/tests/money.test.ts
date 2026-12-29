import { formatPesos, parsePesos } from '@/lib/money';

describe('formatPesos', () => {
  it('shows whole pesos without decimals', () => {
    expect(formatPesos(3000)).toBe('₱30');
    expect(formatPesos(0)).toBe('₱0');
  });

  it('shows centavos when there are some', () => {
    expect(formatPesos(125050)).toBe('₱1,250.50');
    expect(formatPesos(5)).toBe('₱0.05');
  });

  it('adds thousands commas', () => {
    expect(formatPesos(100000000)).toBe('₱1,000,000');
  });

  it('shows a minus sign for money taken out', () => {
    expect(formatPesos(-3000)).toBe('-₱30');
  });

  it('refuses amounts that are not whole centavos', () => {
    expect(() => formatPesos(10.5)).toThrow();
  });
});

describe('parsePesos', () => {
  it('reads what a person types', () => {
    expect(parsePesos('30')).toBe(3000);
    expect(parsePesos('₱1,250.50')).toBe(125050);
    expect(parsePesos('99.5')).toBe(9950);
  });

  it('rejects anything that is not an amount', () => {
    expect(parsePesos('')).toBeNull();
    expect(parsePesos('abc')).toBeNull();
    expect(parsePesos('-5')).toBeNull();
    expect(parsePesos('1.234')).toBeNull();
  });

  it('round trips with formatPesos', () => {
    expect(parsePesos(formatPesos(123456))).toBe(123456);
  });
});
