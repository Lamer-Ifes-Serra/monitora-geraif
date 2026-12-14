import { describe, it, expect } from 'vitest';
import { fmtEnergy } from '@/lib/energy-format';
describe('fmtEnergy', () => {
  it('mantém kWh abaixo de 1000', () => expect(fmtEnergy(705.7)).toBe('705,70 kWh'));
  it('usa MWh a partir de 1000 kWh', () => expect(fmtEnergy(4547.91)).toBe('4,55 MWh'));
  it('usa GWh a partir de 1.000.000 kWh', () => expect(fmtEnergy(2_500_000)).toBe('2,50 GWh'));
  it('negativos também escalam', () => expect(fmtEnergy(-1500)).toBe('-1,50 MWh'));
});
