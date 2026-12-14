import { describe, it, expect } from 'vitest';
import { prBand, yieldLosses } from './performance';

describe('faixas de PR', () => {
  it('80% ou mais é verde', () => expect(prBand(0.8)).toBe('good'));
  it('entre 75% e 80% é laranja', () => expect(prBand(0.77)).toBe('ok'));
  it('abaixo de 75% é alerta', () => expect(prBand(0.74)).toBe('low'));
});
it('perdas Lc = Yr − Ya e Lu = Ya − Yf', () => {
  const l = yieldLosses(5, 4.4, 4.2);
  expect(l.lc).toBeCloseTo(0.6); expect(l.lu).toBeCloseTo(0.2);
});
