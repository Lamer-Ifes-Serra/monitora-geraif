import { describe, it, expect } from 'vitest';
import { plantIndicators, estimateModuleTemp } from '@/lib/plant-real';

describe('indicadores reais da usina', () => {
  it('PR = Yf / Yr com 119 kWp', () => {
    const r = plantIndicators(224.7, 4.5);
    expect(r.yf).toBeCloseTo(1.888, 3);
    expect(r.pr).toBeCloseTo(0.4196, 3);
  });
  it('sem irradiação o PR é zero', () => expect(plantIndicators(10, 0).pr).toBe(0));
  it('temperatura NOCT a 800 W/m² e 20 °C vale 45 °C', () => expect(estimateModuleTemp(20, 800)).toBe(45));
});
