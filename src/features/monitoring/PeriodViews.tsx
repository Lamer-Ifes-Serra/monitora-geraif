import { fmtEnergy } from '@/lib/energy-format';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { Card, SectionHeader, Page } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { INVERTERS } from '@/data/simulatedData';
import { InverterPeriodCards, InverterPeriodInsights } from './InverterPeriodInsights';
import { getInverterPeriod, getInverterDcPeriod, getInverterDcBuckets, INVERTER_IDS } from '@/lib/inverter.functions';
import { LineChart, Line } from 'recharts';
import { MpptVoltagePeriodCard } from './MpptVoltageCard';
import { useState } from 'react';

const INV_COLORS: Record<string, string> = { INV01: 'var(--gen)', INV02: 'var(--data)', INV03: 'var(--irr)', INV04: 'var(--purple)' };
const AXIS = { fontSize: 11, fill: 'var(--muted-foreground)' };
const nominal = (id: string) => INVERTERS.find(i => i.id === id)?.nominalKw ?? 1;
const fmt = (v: number | null | undefined, d = 1) => (v == null ? '—' : v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }));
const br = (d: string) => d.split('-').reverse().join('/');

function Kpi({ l, v, tone = 'text-foreground' }: { l: string; v: string; tone?: string }) {
  return <Card className="p-4"><div className="text-[10px] uppercase tracking-wider text-muted-foreground">{l}</div><div className={`mt-1 font-mono text-[20px] ${tone}`}>{v}</div></Card>;
}

/** Inversores em períodos longos: grandezas acumuladas por equipamento. */
export function InvertersPeriodView({ start, end, header }: { start: string; end: string; header: React.ReactNode }) {
  const q = useQuery({ queryKey: ['inverters', 'period', start, end], queryFn: () => getInverterPeriod({ data: { start, end } }) });
  const rows = q.data?.rows ?? [];
  const withE = rows.filter(r => r.energy != null);
  const daysCount = q.data?.byDay.length ?? 0;
  const chart = rows.map(r => ({ id: r.inverterId, energy: r.energy, yield: r.energy == null ? null : r.energy / nominal(r.inverterId) }));
  return (
    <Page>
      {header}
      {q.isLoading ? <Card className="p-5 text-[13px] text-muted-foreground">Consultando…</Card> : !withE.length ? (
        <Card className="p-5 text-[13px] text-muted-foreground">Não há energia registrada dos inversores entre {br(start)} e {br(end)}.</Card>
      ) : <>
        <InverterPeriodCards rows={rows} start={start} end={end} byDay={q.data!.byDay} />
        <div className={`grid grid-cols-1 gap-3 ${daysCount > 1 ? 'lg:grid-cols-2' : ''}`}>
          <Card className="p-5">
            <SectionHeader>Rendimento específico (kWh/kW nominal)</SectionHeader>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chart}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="id" tick={AXIS} tickLine={false} axisLine={false} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} width={45} />
                <Tooltip cursor={false} content={<ChartTooltip colorFor={e => INV_COLORS[String(e.payload?.['id'] ?? '')]} formatter={(v: number) => [`${fmt(v, 2)} kWh/kW`, 'Rendimento']} />} />
                <Bar activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} dataKey="yield" maxBarSize={64} radius={[3, 3, 0, 0]} isAnimationActive={false}>
                  {chart.map(c => <Cell key={c.id} fill={INV_COLORS[c.id]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>
          {daysCount > 1 && (
            <Card className="p-5">
              <SectionHeader>Geração diária por inversor (kWh)</SectionHeader>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={q.data!.byDay.map(d => ({ ...d, label: `${d.day.slice(8)}/${d.day.slice(5, 7)}` }))}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ ...AXIS, fontSize: 10 }} tickLine={false} axisLine={false} minTickGap={16} />
                  <YAxis tick={AXIS} tickLine={false} axisLine={false} width={45} />
                  <Tooltip cursor={false} content={<ChartTooltip formatter={(v: number, n: string) => [fmtEnergy(v), n]} />} />
                  {INVERTER_IDS.map(id => <Bar activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} key={id} dataKey={id} stackId="e" maxBarSize={48} fill={INV_COLORS[id]} isAnimationActive={false} />)}
                </BarChart>
              </ResponsiveContainer>
            </Card>
          )}
        </div>
        <InverterPeriodInsights start={start} end={end} byDay={q.data!.byDay} />
      </>}
    </Page>
  );
}

/** Intervalos para a evolução: dias (semana/mês), meses (ano) ou anos (todos). */
function buckets(start: string, end: string) {
  const days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
  const out: { label: string; start: string; end: string }[] = [];
  if (days <= 31) {
    for (let t = Date.parse(start); t <= Date.parse(end); t += 86400000) { const d = new Date(t).toISOString().slice(0, 10); out.push({ label: d.slice(8, 10) + '/' + d.slice(5, 7), start: d, end: d }); }
  } else if (days <= 366) {
    const y = Number(start.slice(0, 4));
    for (let m = 1; m <= 12; m++) out.push({ label: ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][m - 1]!, start: `${y}-${String(m).padStart(2, '0')}-01`, end: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) });
  } else {
    for (let y = Number(start.slice(0, 4)); y <= Number(end.slice(0, 4)); y++) out.push({ label: String(y), start: `${y}-01-01`, end: `${y}-12-31` });
  }
  return out;
}

const MPPT_COLORS = ['var(--data)', 'var(--gen)', 'var(--irr)', 'var(--purple)'];

/** Strings PV em períodos longos: mesma estrutura da visão Dia, com grandezas acumuladas. */
export function StringsPeriodView({ start, end, inverterId }: { start: string; end: string; inverterId: typeof INVERTER_IDS[number] }) {
  const [selectedMppt, setSelectedMppt] = useState<string | null>(null);
  const q = useQuery({ queryKey: ['inverters', 'dc-period', start, end, inverterId], queryFn: () => getInverterDcPeriod({ data: { start, end, inverterId } }) });
  const bk = buckets(start, end);
  const evo = useQuery({ queryKey: ['inverters', 'dc-buckets', start, end, inverterId], queryFn: () => getInverterDcBuckets({ data: { inverterId, buckets: bk } }) });
  const ch = q.data?.channels ?? [];
  const strings = ch.filter(c => c.type === 'string');
  const mppts = ch.filter(c => c.type === 'mppt').map(c => {
    const strs = [1, 2, 3].map(k => (c.channel - 1) * 3 + k).map(n => strings.find(s => s.channel === n) ?? { channel: n, energy: 0, meanCurrent: null, samples: 0, type: 'string' as const });
    const vals = strs.map(s => s.energy).filter(v => v > 0.01).sort((a, b) => a - b);
    const med = vals[Math.floor(vals.length / 2)] ?? 0;
    return { id: `MPPT${c.channel}`, energy: c.energy, current: c.meanCurrent, strings: strs.map(s => ({ id: `PV${s.channel}`, energy: s.energy, current: s.meanCurrent, ratio: s.energy > 0.01 && med ? s.energy / med : null })) };
  });
  const history = (evo.data ?? []).map(b => ({ time: b.label, ...Object.fromEntries(b.mppts.map(m => [`MPPT${m.channel}`, m.energy])) }));
  if (q.isLoading) return <Card className="p-5 text-[13px] text-muted-foreground">Consultando…</Card>;
  if (!ch.length) return <Card className="p-5 text-[13px] text-muted-foreground">Não há medições DC de {inverterId} entre {br(start)} e {br(end)}.</Card>;
  const unitLabel = bk.length && bk[0]!.start === bk[0]!.end ? 'Evolução diária' : bk.length === 12 ? 'Evolução mensal' : 'Evolução anual';
  return <>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3 gap-3">
          <SectionHeader className="whitespace-nowrap">Energia por MPPT — {inverterId}</SectionHeader>
          <span className="text-[11px] text-muted-foreground text-right">{br(start)} a {br(end)} · {q.data!.days} dias</span>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={mppts.map(m => ({ name: m.id, energy: m.energy }))}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} width={55} />
            <Tooltip cursor={false} content={<ChartTooltip formatter={(v: number) => [fmtEnergy(v), 'Energia DC']} />} />
            <Bar activeBar={{ fillOpacity: 1, stroke: 'var(--foreground)', strokeWidth: 1.5 }} dataKey="energy" maxBarSize={64} radius={[3, 3, 0, 0]} fill="var(--data)" fillOpacity={0.8} isAnimationActive={false}
              onClick={(d: { name: string }) => setSelectedMppt(s => s === d.name ? null : d.name)} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3 gap-3">
          <SectionHeader className="whitespace-nowrap">{unitLabel} por MPPT</SectionHeader>
          <span className="text-[11px] text-muted-foreground shrink-0 whitespace-nowrap">{evo.isLoading ? 'Consultando…' : selectedMppt ? `Destaque: ${selectedMppt}` : 'Todos os MPPTs'}</span>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={history}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} width={55} />
            <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [fmtEnergy(v), n]} />} />
            {mppts.map((m, i) => <Line isAnimationActive={false} key={m.id} type="monotone" dataKey={m.id} stroke={MPPT_COLORS[i % 4]} strokeWidth={selectedMppt === m.id ? 2.5 : 1.4} strokeOpacity={selectedMppt && selectedMppt !== m.id ? 0.25 : 1} dot={history.length <= 12} />)}
          </LineChart>
        </ResponsiveContainer>
      </Card>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {mppts.map(m => (
        <Card key={m.id} className={`p-4 transition-all cursor-pointer ${selectedMppt === m.id ? 'border-data' : ''}`} onClick={() => setSelectedMppt(s => s === m.id ? null : m.id)}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2"><span className="font-display font-semibold text-[13px] text-foreground">{m.id}</span><span className="text-[11px] text-muted-foreground">{inverterId}</span></div>
            <div className="flex gap-4 text-[11px] font-mono text-foreground">
              <span><span className="text-muted-foreground">E: </span>{fmtEnergy(m.energy)}</span>
              <span><span className="text-muted-foreground">I méd: </span>{m.current != null ? `${fmt(m.current)} A` : '—'}</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {m.strings.map(s => {
              const ok = s.energy > 0.01;
              return (
                <div key={s.id} className={`rounded-md p-2.5 border text-[11px] ${ok ? 'bg-gen/10 border-gen/30' : 'bg-card border-border'}`}>
                  <div className="flex items-center justify-between mb-1"><span className="font-mono font-medium text-foreground">{s.id}</span><span className="w-2 h-2 rounded-full" style={{ backgroundColor: ok ? 'var(--gen)' : 'var(--border)' }} /></div>
                  {ok ? <div className="space-y-0.5 font-mono text-muted-foreground"><div>E {fmtEnergy(s.energy)}</div><div>I {s.current != null ? `${fmt(s.current, 2)} A` : '—'}</div></div> : <div className="text-muted-foreground italic">Sem geração</div>}
                </div>
              );
            })}
          </div>
        </Card>
      ))}
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="p-5">
        <SectionHeader>Heatmap de Energia das Strings — {inverterId}</SectionHeader>
        <div className="text-[11px] text-muted-foreground mb-3">Energia de cada string relativa à mediana do seu MPPT no período.</div>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${mppts.length}, minmax(0, 1fr))` }}>
          {mppts.map(m => (
            <div key={m.id}>
              <div className="text-[10px] text-muted-foreground mb-1 text-center">{m.id}</div>
              {m.strings.map(s => {
                const r = s.ratio;
                const tone = r == null ? 'bg-muted text-muted-foreground border-border' : r > 0.92 ? 'bg-gen/15 text-gen border-gen/40' : r >= 0.75 ? 'bg-irr/15 text-irr border-irr/40' : 'bg-crit/15 text-crit border-crit/40';
                return <div key={s.id} className={`border rounded-md p-2 mb-2 text-center font-mono ${tone}`}><div className="text-foreground mb-1 text-[10px]">{s.id}</div><span className="text-xs font-semibold">{r != null ? `${(r * 100).toFixed(0)}%` : '—'}</span></div>;
              })}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 mt-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-gen" />Normal ({'>'}92%)</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-irr" />Atenção (75–92%)</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-crit" />Possível anomalia ({'<'}75%)</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-muted border border-border" />Sem dados</span>
        </div>
      </Card>
      <MpptVoltagePeriodCard start={start} end={end} inverterId={inverterId} />
    </div>
  </>;
}
