import { describe, expect, it } from 'vitest';
import { gapReportColumns, gapReportRows } from '@/lib/report-gaps';
import { toCsv } from '@/lib/reports';

const gap = (blocks: number) => ({ source: 'Estação meteorológica', start: '2022-01-01T03:00:00Z', end: new Date(Date.parse('2022-01-01T03:00:00Z') + blocks * 900000).toISOString(), blocks });

describe('lacunas completas do relatório de qualidade', () => {
  it('preserva todas as lacunas sem limitar a 12 ou 50 registros', () => {
    const rows = gapReportRows(Array.from({ length: 83 }, () => gap(1)));
    expect(rows).toHaveLength(83);
    expect(toCsv({ columns: gapReportColumns, rows }).split('\r\n')).toHaveLength(84);
  });
  it.each([
    [1, 'Gaps de minutos', '15 min'],
    [4, 'Gaps de horas', '1 h'],
    [96, 'Gaps de dias', '1 dia'],
    [2880, 'Gaps de meses', '1 mês'],
    [35040, 'Gaps de anos', '1 ano'],
  ])('inclui lacuna de %i blocos na faixa correspondente', (blocks, faixa, duracao) => {
    const rows = gapReportRows([gap(blocks)]);
    expect(rows[0]).toMatchObject({ blocos: blocks, faixa, duracao });
  });
});