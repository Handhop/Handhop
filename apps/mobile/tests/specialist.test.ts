jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-file-system', () => ({ File: class {} }));
jest.mock('@/lib/image', () => ({ shrinkPhoto: jest.fn() }));

import { copy } from '@/lib/copy';
import { plainError } from '@/lib/specialist';

describe('plainError', () => {
  it('keeps only the sentence from a database error', () => {
    expect(plainError("outside_area: Handhop isn't in this area yet.")).toBe("Handhop isn't in this area yet.");
  });
  it('keeps a sentence that has a colon inside it', () => {
    expect(plainError('bad_id: Enter your ID number: as written.')).toBe('Enter your ID number: as written.');
  });
  it('uses a plain fallback when there is no sentence', () => {
    expect(plainError('fetch failed')).toBe(copy.errors.generic);
    expect(plainError(null)).toBe(copy.errors.generic);
  });
});
