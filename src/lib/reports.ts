import type { DateGranularity } from '@/components/DatePeriodSelector';

/** Five thematic reports; the period is chosen independently (Dia → 15 min, longer → daily/monthly). */
export const REPORT_TYPES = [
  { id: 'geracao', label: 'Geração e Desempenho', desc: 'Energia, yield, PR, disponibilidade e receita estimada' },
  { id: 'eletrico', label: 'Medições Elétricas', desc: 'Potências AC/DC, tensões, correntes e temperatura por inversor' },
  { id: 'meteorologia', label: 'Recurso Solar e Meteorologia', desc: 'Radiações, temperaturas, umidades, pressão atmosférica, vento e chuva' },
  { id: 'eficiencia', label: 'Eficiência Energética', desc: 'Energia medida versus energia esperada pelo modelo' },
  { id: 'qualidade', label: 'Qualidade dos Dados', desc: 'Recebimento, lacunas de comunicação e valores suspeitos' },
] as const;
export type ReportType = (typeof REPORT_TYPES)[number]['id'];
export const REPORT_IDS = REPORT_TYPES.map(r => r.id) as [ReportType, ...ReportType[]];

export type ReportValue = string | number | null;
export type ReportColumn = { key: string; label: string; digits?: number; align?: 'left' | 'right' };
export type ReportData = {
  type: ReportType; granularity: DateGranularity; date: string;
  resolution: string; summary: { label: string; value: string }[];
  columns: ReportColumn[]; rows: Record<string, ReportValue>[];
};

export function formatCell(v: ReportValue, digits?: number): string {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number') return Number.isFinite(v) ? v.toLocaleString('pt-BR', { minimumFractionDigits: digits ?? 0, maximumFractionDigits: digits ?? 2 }) : '';
  return v;
}

/** CSV com ";" e vírgula decimal, compatível com o Excel em português. */
export function toCsv(report: Pick<ReportData, 'columns' | 'rows'>): string {
  const esc = (s: string) => (/[;"\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);
  const head = report.columns.map(c => esc(c.label)).join(';');
  const body = report.rows.map(r => report.columns.map(c => {
    const v = r[c.key]; if (v === null || v === undefined) return '';
    return esc(typeof v === 'number' ? String(v).replace('.', ',') : v);
  }).join(';'));
  return [head, ...body].join('\r\n');
}
