import { describe, expect, it } from 'vitest';
import { mpptStrings } from '@/lib/mppt-groups';
describe('mpptStrings', () => {
  it('agrupa três strings por MPPT', () => {
    expect(mpptStrings(1)).toEqual([1, 2, 3]);
    expect(mpptStrings(4)).toEqual([10, 11, 12]);
  });
});
