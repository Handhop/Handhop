import { validateDetails, validateSignUp } from '@/lib/signup';

const good = { firstName: ' Maria ', lastName: 'Santos', email: ' Maria@Example.COM ', phone: '0917 123 4567' };

describe('validateSignUp', () => {
  it('cleans up good details', () => {
    expect(validateSignUp(good)).toEqual({
      ok: true,
      value: { firstName: 'Maria', lastName: 'Santos', email: 'maria@example.com', phoneE164: '+639171234567' },
    });
  });

  it('asks for one thing at a time, in plain words', () => {
    expect(validateSignUp({ ...good, firstName: '  ' })).toEqual({ ok: false, error: 'Enter your first name.' });
    expect(validateSignUp({ ...good, lastName: '' })).toEqual({ ok: false, error: 'Enter your last name.' });
    expect(validateSignUp({ ...good, email: 'maria@' }).ok).toBe(false);
    expect(validateSignUp({ ...good, email: 'maria example.com' }).ok).toBe(false);
    expect(validateSignUp({ ...good, phone: '12345' }).ok).toBe(false);
  });
});

describe('validateDetails', () => {
  it('trims, squeezes spaces and lower-cases the email', () => {
    expect(validateDetails('  Ana   Cruz ', 'ANA@Example.test')).toEqual({ ok: true, fullName: 'Ana Cruz', email: 'ana@example.test' });
  });
  it('refuses a one-letter name and a bad email', () => {
    expect(validateDetails('A', 'a@b.co').ok).toBe(false);
    expect(validateDetails('Ana Cruz', 'nope').ok).toBe(false);
  });
});
