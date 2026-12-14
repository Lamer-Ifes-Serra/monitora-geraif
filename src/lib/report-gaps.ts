import { GAP_PERIODS, gapDuration, gapPeriod } from '@/lib/gap-periods';
import type { ReportColumn, ReportValue } from '@/lib/reports';

export type ReportGap = { source: string; start: string; end: string; blocks: number };

export const gapReportColumns: ReportColumn[] = [
  { key: 'fonte', label: 'Fonte' },
  { key: 'faixa', label: 'Faixa de duração' },
  { key: 'inicio', label: 'Início' },
  { key: 'fim', label: 'Fim' },
  { key: 'blocos', label: 'Blocos de 15 min', digits: 0, align: 'right' },
  { key: 'duracao', label: 'Duração' },
];

export function gapReportRows(gaps: readonly ReportGap[]): Record<string, ReportValue>[] {
  const dateTime = (iso: string) => {
    const local = new Date(Date.parse(iso) - 3 * 3600000).toISOString();
    return `${local.slice(0, 10).split('-').reverse().join('/')} ${local.slice(11, 16)}`;
  };
  return gaps.map(gap => ({
    fonte: gap.source,
    faixa: GAP_PERIODS.find(period => period.id === gapPeriod(gap.blocks))?.label ?? '',
    inicio: dateTime(gap.start),
    fim: dateTime(gap.end),
    blocos: gap.blocks,
    duracao: gapDuration(gap.blocks),
  }));
}