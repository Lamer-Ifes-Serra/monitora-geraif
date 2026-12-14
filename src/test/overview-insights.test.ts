import { describe, it, expect } from 'vitest';
import { buildInsights, stringAnomalies } from '@/lib/overview-insights';
const base = { pr: null, energy: 0, climateExpected: null, inverterEnergy: {}, dataValid: null, stringAlerts: [] };
describe('buildInsights', () => {
  it('PR acima de 80% é positivo', () => { expect(buildInsights({ ...base, pr: 0.843 })[0]).toEqual({ tone: 'good', text: 'PR de 84,3%, acima da meta de 80%.' }); });
  it('PR abaixo de 80% é alerta', () => { expect(buildInsights({ ...base, pr: 0.75 })[0]!.tone).toBe('warn'); });
  it('compara com esperado pelo clima', () => { expect(buildInsights({ ...base, energy: 224, climateExpected: 200 })[0]!.text).toBe('Geração 12% acima do esperado pelo clima.'); });
  it('INV04 (14 kW) não entra na comparação de inversores', () => {
    const r = buildInsights({ ...base, inverterEnergy: { INV01: 100, INV02: 100, INV03: 100, INV04: 30 } });
    expect(r.some(x => x.text.includes('INV04'))).toBe(false);
  });
  it('aponta inversor 10% abaixo da média', () => {
    const r = buildInsights({ ...base, inverterEnergy: { INV01: 80, INV02: 110, INV03: 110 } });
    expect(r[0]!.text.startsWith('INV01 gerou')).toBe(true);
  });
});
describe('stringAnomalies', () => {
  it('marca string abaixo de 70% da mediana', () => {
    const c = [5, 5, 5, 3].map((m, i) => ({ type: 'string', channel: i + 1, meanCurrent: m }));
    expect(stringAnomalies('INV02', c)).toEqual(['INV02 PV4']);
  });
});
