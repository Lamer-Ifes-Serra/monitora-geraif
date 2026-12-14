import { energyParts, fmtEnergy } from '@/lib/energy-format';
import { useMemo, useState } from 'react';
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { DatePeriodSelector, type DateGranularity } from '@/components/DatePeriodSelector';
import { Page, Card, SectionHeader, MetricCard } from '@/components/geraif';
import { ChartTooltip, type TooltipEntry } from '@/components/ChartTooltip';
import { Input } from '@/components/ui/input';
import { useRealDaily } from '@/lib/plant-real';
import { goalReport, annualGoal, DEFAULT_SPECIFIC_YIELD } from '@/lib/goals';
import { ModelSection } from '@/features/analysis/ModelExpected';
import { axisDate, axisInterval } from '@/lib/date-format';

const PERIOD = { day: 'dia', week: 'semana', month: 'mes', year: 'ano', all: 'todos' } as const;
const fmt = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** A barra de realizado é verde quando a meta do dia foi atingida e laranja quando não. */
const realizadoColor = (e: TooltipEntry) => {
  if (e.name !== 'realizado') return undefined;
  return Number(e.payload?.['atingido'] ?? 0) >= 100 ? 'var(--gen)' : 'var(--alert)';
};

export default function Goals() {
  const [granularity, setGranularity] = useState<DateGranularity>('month');
  const [date, setDate] = useState('2026-10-01');
  const [yieldTarget, setYieldTarget] = useState(DEFAULT_SPECIFIC_YIELD);
  const real = useRealDaily();
  const report = useMemo(() => goalReport(PERIOD[granularity], date, yieldTarget || DEFAULT_SPECIFIC_YIELD, real), [granularity, date, yieldTarget, real]);
  const pct = Math.min(report.achievement, 150);
  const tone = report.achievement >= 100 ? 'text-gen' : report.achievement >= 90 ? 'text-irr' : 'text-crit';
  const bar = report.achievement >= 100 ? 'bg-gen' : report.achievement >= 90 ? 'bg-irr' : 'bg-crit';
  const hit = report.rows.filter(r => r.atingido >= 100).length;

  return (
    <Page>
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <span className="text-[11px] text-muted-foreground">Produtividade alvo (kWh/kWp/ano)</span>
          <Input type="number" min={500} max={2500} value={yieldTarget} onChange={e => setYieldTarget(Number(e.target.value))} className="control-surface h-10 w-40 font-mono text-foreground" aria-label="Produtividade alvo" />
        </div>
        <div className="flex h-10 items-center text-[11px] text-muted-foreground">Meta anual: <span className="ml-1 font-mono text-foreground">{fmtEnergy(annualGoal(yieldTarget || DEFAULT_SPECIFIC_YIELD))}</span></div>
        <div className="ml-auto"><DatePeriodSelector granularity={granularity} date={date} onGranularityChange={setGranularity} onDateChange={setDate} /></div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <MetricCard label="Meta do período" value={energyParts(report.goal).value} unit={energyParts(report.goal).unit} color="cyan" sub="Ajustada pela sazonalidade" tooltip="Meta anual distribuída por mês conforme a sazonalidade solar e dividida pelos dias." />
        <MetricCard label="Realizado" value={energyParts(report.realized).value} unit={energyParts(report.realized).unit} color="green" sub={granularity === 'day' ? 'Geração do dia' : 'Histórico do período'} tooltip="Energia AC injetada no período selecionado." />
        <MetricCard label="Esperado pelo clima" value={energyParts(report.climate).value} unit={energyParts(report.climate).unit} color="orange" sub="Irradiação medida × PR 80%" tooltip="119 kWp × irradiação diária medida pela estação × PR de referência de 80%. Considera só os dias com medição." />
        <MetricCard label="Atingimento" value={report.achievement.toFixed(1)} unit="%" color={report.achievement >= 100 ? 'green' : 'orange'} sub="Realizado / meta" tooltip="Percentual da meta alcançado no período." />
        <MetricCard label="Desvio" value={`${report.gap >= 0 ? '+' : ''}${energyParts(report.gap).value}`} unit={energyParts(report.gap).unit} color={report.gap >= 0 ? 'green' : 'orange'} sub={report.gap >= 0 ? 'Acima da meta' : 'Abaixo da meta'} tooltip="Diferença entre a energia realizada e a meta." />
      </div>

      <Card className="p-5">
        <div className="mb-2 flex items-center justify-between">
          <SectionHeader>Progresso da meta</SectionHeader>
          <span className={`font-mono text-[14px] ${tone}`}>{report.achievement.toFixed(1)}%</span>
        </div>
        <div className="relative h-3 overflow-hidden rounded-full bg-secondary">
          <div className={`h-full rounded-full transition-all duration-700 ${bar}`} style={{ width: `${(pct / 150) * 100}%` }} />
          <span className="absolute inset-y-0 w-0.5 bg-foreground/70" style={{ left: `${(100 / 150) * 100}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground"><span>0%</span><span style={{ marginLeft: '33%' }}>Meta 100%</span><span>150%</span></div>
        {granularity !== 'day' && <div className="mt-3 text-[12px] text-muted-foreground">{hit} de {report.rows.length} {granularity === 'month' ? 'dias' : granularity === 'year' ? 'meses' : 'anos'} atingiram a meta.</div>}
      </Card>

      {granularity !== 'day' && (
        <Card className="p-5">
          <SectionHeader>Meta vs Realizado</SectionHeader>
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={report.rows} margin={{ top: 4, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tickFormatter={axisDate} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} interval={axisInterval(report.rows.length)} />
              <YAxis width={56} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
              <Tooltip cursor={false} content={<ChartTooltip formatter={(v: number, n: string) => [fmtEnergy(v), n === 'realizado' ? 'Realizado' : n === 'clima' ? 'Esperado pelo clima' : 'Meta planejada']} colorFor={realizadoColor} />} />
              <Legend formatter={v => (v === 'realizado' ? 'Realizado' : v === 'clima' ? 'Esperado pelo clima' : 'Meta planejada')} wrapperStyle={{ fontSize: 11 }} />
              <Bar activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} dataKey="realizado" fill="var(--gen)" radius={[3, 3, 0, 0]}>
                {report.rows.map(r => <Cell key={r.label} fill={r.atingido >= 100 ? 'var(--gen)' : 'var(--alert)'} />)}
              </Bar>
              <Line dataKey="meta" stroke="var(--data)" strokeWidth={2} strokeDasharray="5 4" dot={false} />
              <Line dataKey="clima" stroke="var(--irr)" strokeWidth={2} dot={{ r: 3, fill: 'var(--irr)' }} connectNulls={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>
      )}
      <ModelSection granularity={granularity} date={date} rows={report.rows} />
    </Page>
  );
}
