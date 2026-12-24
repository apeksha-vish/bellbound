import { describe, expect, it } from 'vitest';
import { playerHeight, roomSize, wallCenter, wallThickness } from './config';

describe('room configuration', () => {
  it('places walls at the interior boundary', () => {
    expect(wallCenter(roomSize, wallThickness)).toBe(9.75);
    expect(playerHeight).toBeGreaterThan(0);
  });
  it('rejects impossible wall dimensions', () => {
    expect(() => wallCenter(1, 2)).toThrow(RangeError);
  });
});
