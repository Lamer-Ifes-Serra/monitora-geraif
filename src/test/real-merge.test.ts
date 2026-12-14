import { describe, it, expect } from 'vitest';
import { getPeriodData, dayMetrics } from '@/lib/period-data';
import { expectedPower } from '@/lib/plant-real';

const real = { '2026-10-21': { energy: 224.7, irradiation: 2.1 } };

describe('dados reais × exemplo', () => {
  it('dia com medição usa a energia real', () => {
    expect(dayMetrics('2026-10-21', real).energy).toBe(224.7);
    expect(dayMetrics('2026-10-21', real).real).toBe(true);
  });
  it('dia sem medição continua com exemplo', () => {
    expect(dayMetrics('2026-10-22', real).real).toBe(false);
  });
  it('mês conta só os dias reais existentes', () => {
    expect(getPeriodData('mes', '2026-10-01', real).realDays).toBe(1);
  });
  it('CO₂ evitado com energia real (0,075 kg/kWh)', () => {
    expect(getPeriodData('dia', '2026-10-21', real).energy * 0.075).toBeCloseTo(16.85, 2);
  });
  it('modelo sem irradiância gera zero', () => {
    expect(expectedPower(0, 25)).toBe(0);
  });
});
