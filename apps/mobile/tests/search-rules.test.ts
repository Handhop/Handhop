import { availabilityText, distanceText, initials, ratingText, startsAtText, widerRadius } from '@/features/search/search-rules';

describe('search rules', () => {
  it('widens 1 to 3 to 5 to 10 and then stops', () => {
    expect(widerRadius(1)).toBe(3);
    expect(widerRadius(3)).toBe(5);
    expect(widerRadius(5)).toBe(10);
    expect(widerRadius(10)).toBeNull();
  });
  it('writes distance in plain words', () => {
    expect(distanceText(0)).toBe('Right here');
    expect(distanceText(2.46)).toBe('2.5 km away');
  });
  it('writes status, rating and price', () => {
    expect(availabilityText('available')).toBe('Available');
    expect(availabilityText('busy')).toBe('Busy');
    expect(availabilityText('offline')).toBe('Offline');
    expect(ratingText(4.76, 31)).toBe('4.8 (31)');
    expect(ratingText(0, 0)).toBe('New');
    expect(startsAtText(35000)).toBe('From ₱350');
  });
  it('makes initials', () => {
    expect(initials('Mario Dela Cruz')).toBe('MC');
    expect(initials('Liza')).toBe('L');
    expect(initials('   ')).toBe('?');
  });
});
