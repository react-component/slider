import { getClosestEnabledHandleIndex } from '../src/hooks/useOffset';

describe('getClosestEnabledHandleIndex', () => {
  it('shares the boundary search across a long run of enabled handles', () => {
    const values = Array.from({ length: 1024 }, (_, index) => index);
    let checks = 0;
    const disabled = (index: number) => {
      checks += 1;
      return index === 50 || index === 900;
    };

    const closest = getClosestEnabledHandleIndex(values, 505.5, 0, 1023, 0, disabled);
    expect(closest).toBe(506);
    expect(checks).toBeLessThanOrEqual(3 * values.length);
  });

  it('starts a new range after each disabled anchor and keeps the gap', () => {
    const values = [1, 3, 5, 6, 8, 10, 12, 14];
    const disabled = (index: number) => index === 2 || index === 3 || index === 6;
    const closest = (target: number) =>
      getClosestEnabledHandleIndex(values, target, 0, 16, 1, disabled);

    expect(closest(4)).toBe(1);
    expect(closest(5.5)).toBe(-1);
    expect(closest(7)).toBe(4);
    expect(closest(9)).toBe(5);
    expect(closest(12)).toBe(-1);
    expect(closest(13)).toBe(7);
  });
});
