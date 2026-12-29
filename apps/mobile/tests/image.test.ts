import { fitWithin } from '@/lib/image';

describe('fitWithin', () => {
  it('shrinks a big landscape photo so the long side is 1280', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1280, height: 960 });
  });
  it('shrinks a big portrait photo so the long side is 1280', () => {
    expect(fitWithin(3000, 4000)).toEqual({ width: 960, height: 1280 });
  });
  it('never makes a small photo bigger', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
  it('leaves a photo that is exactly the limit alone', () => {
    expect(fitWithin(1280, 720)).toEqual({ width: 1280, height: 720 });
  });
  it('accepts a different limit', () => {
    expect(fitWithin(2000, 1000, 500)).toEqual({ width: 500, height: 250 });
  });
});
