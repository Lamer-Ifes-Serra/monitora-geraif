import { describe, it, expect } from 'vitest';
import { revenue, A4_TARIFF } from '@/lib/financial';
describe('receita gerada', () => {
  it('usa tarifa A4 de R$ 0,90/kWh', () => { expect(A4_TARIFF).toBe(0.9); expect(revenue(224.7)).toBeCloseTo(202.23, 2); });
});
