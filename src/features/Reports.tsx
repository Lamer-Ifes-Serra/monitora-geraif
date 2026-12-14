import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { FileSpreadsheet, FileText, FileDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Page, Card, SectionHeader } from '@/components/geraif';
import { Button } from '@/components/ui/button';
import { DatePeriodSelector, type DateGranularity, weekLabel } from '@/components/DatePeriodSelector';
import { useAuth } from '@/lib/auth';
import { REPORT_TYPES, formatCell, type ReportType } from '@/lib/reports';
import { getReport } from '@/lib/reports.functions';
import { exportReportCsv, exportReportPdf, exportReportXlsx } from '@/lib/report-export';

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
function periodLabel(g: DateGranularity, date: string) {
  if (g === 'all') return 'Todos (2022 — 2026)';
  if (g === 'year') return date.slice(0, 4);
  if (g === 'month') return `${MONTHS[Number(date.slice(5, 7)) - 1]} de ${date.slice(0, 4)}`;
  if (g === 'week') return weekLabel(date);
  return date.split('-').reverse().join('/');
}
const PREVIEW_ROWS = 50;

export default function Reports() {
  const [type, setType] = useState<ReportType>('geracao');
  const [granularity, setGranularity] = useState<DateGranularity>('month');
  const [date, setDate] = useState('2026-10-01');
  const { can } = useAuth();
  const fetchReport = useServerFn(getReport);
  const q = useQuery({ queryKey: ['report', type, granularity, date], queryFn: () => fetchReport({ data: { type, granularity, date } }) });
  const def = REPORT_TYPES.find(r => r.id === type) ?? REPORT_TYPES[0];
  const period = periodLabel(granularity, date);
  const report = q.data;
  const canExport = can('export') && !!report && report.rows.length > 0;
  const [busy, setBusy] = useState(false);

  return (
    <Page>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <div className="border-b border-border px-4 pb-2 pt-4"><SectionHeader>Tipo de Relatório</SectionHeader></div>
          <div className="divide-y divide-border" role="listbox" aria-label="Tipo de relatório">
            {REPORT_TYPES.map(r => (
              <button key={r.id} role="option" aria-selected={type === r.id} onClick={() => setType(r.id)}
                className={`w-full px-4 py-3 text-left transition-colors hover:bg-secondary ${type === r.id ? 'bg-secondary' : ''}`}>
                <div className={`text-[13px] font-medium ${type === r.id ? 'text-foreground' : 'text-foreground/85'}`}>{r.label}</div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">{r.desc}</div>
              </button>
            ))}
          </div>
        </Card>

        <div className="min-w-0 space-y-4 lg:col-span-2">
          <Card className="p-5">
            <SectionHeader>Configuração do Relatório</SectionHeader>
            <div className="space-y-4">
              <DatePeriodSelector granularity={granularity} date={date} onGranularityChange={setGranularity} onDateChange={setDate} label="Período"/>
              {type !== 'qualidade' && <p className="text-[12px] text-muted-foreground">
                {granularity === 'day' ? 'No Dia, o relatório traz os registros de 15 minutos.' : granularity === 'year' || granularity === 'all' ? 'Em períodos longos, os registros são consolidados por dia (meteorologia por mês).' : 'Registros consolidados por dia.'}
              </p>}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button variant="secondary" disabled={!canExport} onClick={() => report && exportReportCsv(report, def.label, period)}><FileDown/>Exportar CSV</Button>
                <Button variant="secondary" disabled={!canExport || busy} onClick={async () => { if (!report) return; setBusy(true); try { await exportReportXlsx(report, def.label, period); } catch { toast.error('Não foi possível gerar a planilha.'); } finally { setBusy(false); } }}><FileSpreadsheet/>Exportar Excel</Button>
                <Button variant="secondary" disabled={!canExport} onClick={() => { if (report && !exportReportPdf(report, def.label, period)) toast.error('Permita janelas pop-up para gerar o PDF.'); }}><FileText/>Exportar PDF</Button>
              </div>
              {!can('export') && <p className="text-[12px] text-muted-foreground">Seu nível de acesso não permite exportar dados. Peça a um Administrador.</p>}
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <SectionHeader className="min-w-0">Pré-visualização — {def.label}</SectionHeader>
              {report && <span className="shrink-0 text-[11px] text-muted-foreground">{report.rows.length.toLocaleString('pt-BR')} registros · {report.resolution}</span>}
            </div>
            {q.isLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-[13px] text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin"/>Montando relatório…</div>
            ) : q.isError ? (
              <p className="py-6 text-[13px] text-destructive">Não foi possível montar o relatório. Tente novamente.</p>
            ) : report && (
              <>
                <div className="mb-1 text-[12px] text-muted-foreground">GERAIF · Período: {period}</div>
                <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {report.summary.map(s => (
                    <div key={s.label} className="rounded-lg bg-secondary/60 px-3 py-2">
                      <div className="text-[11px] text-muted-foreground">{s.label}</div>
                      <div className="font-mono text-[15px] text-gen">{s.value}</div>
                    </div>
                  ))}
                </div>
                {report.rows.length === 0 ? (
                  <p className="py-6 text-center text-[13px] text-muted-foreground">Sem registros neste período.</p>
                ) : (
                  <div className="max-h-[26rem] overflow-auto rounded-lg border border-border">
                    <table className="w-full text-[12px]">
                      <thead className="sticky top-0 bg-card">
                        <tr>{report.columns.map(c => <th key={c.key} className={`whitespace-nowrap px-3 py-2 font-medium text-muted-foreground ${c.align === 'right' ? 'text-right' : 'text-left'}`}>{c.label}</th>)}</tr>
                      </thead>
                      <tbody>
                        {(type === 'qualidade' ? report.rows : report.rows.slice(0, PREVIEW_ROWS)).map((r, i) => (
                          <tr key={i} className="border-t border-border">
                            {report.columns.map(c => <td key={c.key} className={`whitespace-nowrap px-3 py-1.5 ${c.align === 'right' ? 'text-right' : 'text-left'} ${typeof r[c.key] === 'number' ? 'font-mono tabular-nums' : ''}`}>{formatCell(r[c.key] ?? null, c.digits)}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {type !== 'qualidade' && report.rows.length > PREVIEW_ROWS && <p className="mt-2 text-[11px] text-muted-foreground">Mostrando {PREVIEW_ROWS} de {report.rows.length.toLocaleString('pt-BR')} registros. A exportação inclui todos.</p>}
              </>
            )}
          </Card>
        </div>
      </div>
    </Page>
  );
}
