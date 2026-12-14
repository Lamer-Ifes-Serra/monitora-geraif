import { describe, it, expect } from 'vitest';
import { annualGoal, dailyGoal, periodGoal, goalReport } from '@/lib/goals';
import { periodDates } from '@/lib/period-data';

describe('metas de geração', () => {
  it('meta anual = potência DC × produtividade específica', () => {
    expect(annualGoal(1000)).toBeCloseTo(140250, 0);
  });
  it('soma das metas diárias de um ano fecha a meta anual', () => {
    expect(periodGoal(periodDates('ano', '2025-01-01'), 1000)).toBeCloseTo(140250, 0);
  });
  it('meta diária de janeiro é maior que a de junho', () => {
    expect(dailyGoal('2025-01-15')).toBeGreaterThan(dailyGoal('2025-06-15'));
  });
  it('relatório do mês tem uma linha por dia', () => {
    expect(goalReport('mes', '2026-09-01').rows).toHaveLength(30);
  });
});

import { climateExpected as ce } from '@/lib/goals';
describe('climateExpected', () => {
  it('119 kWp × irradiação × 0,8', () => {
    expect(ce(['2026-10-21'], { '2026-10-21': { energy: 224.7, irradiation: 2.1 } })).toBeCloseTo(199.92, 2);
  });
  it('sem medição retorna null', () => {
    expect(ce(['2026-10-22'], {})).toBeNull();
  });
});

describe('período semana', () => {
  it('semana de 21/10/2026 tem 7 dias, de 19/10 a 25/10', () => {
    const d = periodDates('semana', '2026-10-21');
    expect(d).toHaveLength(7);
    expect(d[0]).toBe('2026-10-19');
    expect(d[6]).toBe('2026-10-25');
  });
  it('relatório de metas da semana tem 7 linhas', () => {
    expect(goalReport('semana', '2026-10-21').rows).toHaveLength(7);
  });
});
