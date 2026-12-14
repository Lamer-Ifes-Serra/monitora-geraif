import { describe, expect, it } from 'vitest';
import { comparisonConsistency } from '@/lib/comparison-consistency';

const rows = (values: number[]) => values.map((energy, i) => ({ date: `2026-10-${String(i + 1).padStart(2, '0')}`, energy }));
describe('balanço diário entre períodos', () => {
  it('inclui exatamente -5% e +5% na margem e classifica sem arredondamento', () => {
    const result = comparisonConsistency(rows([95, 105, 94.999, 105.001]), rows([100, 100, 100, 100]));
    expect(result.groups.inline.count).toBe(2);
    expect(result.groups.surplus.count).toBe(1);
    expect(result.groups.deficit.count).toBe(1);
  });
  it('exclui referência ausente, zero e valores inválidos, mas aceita geração atual zero', () => {
    const result = comparisonConsistency(rows([0, 100, NaN, 100]), rows([100, 0, 100]));
    expect(result.total).toBe(1);
    expect(result.excluded).toBe(3);
    expect(result.groups.deficit.sumPercent).toBe(-100);
  });
  it('compara anos pelo dia do calendário sem deslocar março no ano bissexto', () => {
    const result = comparisonConsistency([
      { date: '2024-02-29', energy: 100 }, { date: '2024-03-01', energy: 110 },
    ], [{ date: '2023-03-01', energy: 100 }], true);
    expect(result.excluded).toBe(1);
    expect(result.groups.surplus.count).toBe(1);
    expect(result.groups.surplus.sumPercent).toBeCloseTo(10);
  });
  it('usa a média do mesmo dia dos anos de referência em Todos', () => {
    const result = comparisonConsistency([{ date: '2026-10-01', energy: 120 }], [
      { date: '2024-10-01', energy: 80 }, { date: '2025-10-01', energy: 120 },
    ], true);
    expect(result.groups.surplus.sumPercent).toBe(20);
  });
  it('calcula médias por grupo e concentração nas três maiores perdas brutas', () => {
    const result = comparisonConsistency(rows([80, 90, 70, 60, 120]), rows([100, 100, 100, 100, 100]));
    expect(result.groups.deficit.sumPercent / result.groups.deficit.count).toBe(-25);
    expect(result.lossConcentration).toBe(90);
    expect(result.concentratedDays).toBe(3);
  });
});