import { energyParts, fmtEnergy } from '@/lib/energy-format';
import { periodRange, type DateGranularity } from '@/components/DatePeriodSelector';
import { useMemo, useState } from 'react';
import { ComposedChart, BarChart, Bar, PieChart, Pie, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Cell } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { useQuery, useQueries } from '@tanstack/react-query';
import { getPeriodData, type Period } from '@/lib/period-data';
import { axisDate, axisInterval } from '@/lib/date-format';
import { PeriodPicker } from '@/components/PeriodPicker';
import { getPlantDailyRange, getInverterPeriod, getInverterDcPeriod, INVERTER_IDS } from '@/lib/inverter.functions';
import { plantIndicators, PLANT_KWP, INV_NOMINAL } from '@/lib/plant-real';
import { MetricCard, Page, Card, SectionHeader, InfoTip } from '@/components/geraif';
import { ChartTooltip, type TooltipEntry } from '@/components/ChartTooltip';
import { prBand, PR_TARGET, yieldLosses } from '@/lib/performance';

const AXIS = { fontSize: 11, fill: 'var(--muted-foreground)' };
const G: Record<Period, DateGranularity> = { dia: 'day', semana: 'week', mes: 'month', ano: 'year', todos: 'all' };
const BAND_COLOR = { good: 'var(--gen)', ok: 'var(--irr)', low: 'var(--crit)' } as const;
/** O valor de PR no cartão de interação segue a cor da barra daquele dia. */
const prColor = (e: TooltipEntry) => {
  if (e.name !== 'PR') return undefined;
  const pr = e.payload?.['pr'];
  return typeof pr === 'number' ? BAND_COLOR[prBand(pr)] : undefined;
};
const LOSS_INFO: Record<string, string> = {
  Yr: 'Yield de referência: potencial solar do período. Horas que a usina operaria em potência nominal em condições ideais (1000 W/m², 25 °C, sem perdas).',
  Yf: 'Yield final: energia AC entregue à rede por kWp instalado. Yf ÷ Yr é o Performance Ratio.',
  Lc: 'Perdas de captura (lado DC): aquecimento dos módulos, sujidade, sombreamento, descasamento entre strings e cabos DC.',
  Lu: 'Perdas de sistema (conversão/AC): eficiência dos inversores, clipping, cabos AC e paradas de inversores.',
};
const INV_COLOR: Record<string, string> = { INV01: 'var(--gen)', INV02: 'var(--data)', INV03: 'var(--irr)', INV04: 'var(--purple)' };
const pct = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? '—' : (v * 100).toFixed(1));

export default function Performance() {
  const [period, setPeriod] = useState<Period>('mes');
  const [date, setDate] = useState('2026-10-21');
  const sim = useMemo(() => getPeriodData(period, date), [period, date]);
  const { start, end } = periodRange(G[period], date);
  const realQ = useQuery({ queryKey: ['plant-daily-range', start, end, 'tc'], queryFn: () => getPlantDailyRange({ data: { start, end } }), staleTime: 300000 });
  const invQ = useQuery({ queryKey: ['inverters', 'period', start, end], queryFn: () => getInverterPeriod({ data: { start, end } }), staleTime: 300000 });
  const dcQ = useQueries({ queries: INVERTER_IDS.map(id => ({ queryKey: ['inverters', 'dc-period', start, end, id], queryFn: () => getInverterDcPeriod({ data: { start, end, inverterId: id } }), staleTime: 300000 })) });

  const data = useMemo(() => {
    const scope = (realQ.data ?? []).filter(d => d.irradiation);
    if (!scope.length) return { rows: sim.rows.map(r => ({ ...r, prtc: null as number | null })), energy: sim.energy, yr: sim.yr, yf: sim.yf, pr: sim.pr, prtc: null as number | null, cf: sim.cf, real: false };
    const rows = scope.map(d => {
      const k = plantIndicators(d.energy, d.irradiation!);
      const [, m, dd] = d.day.split('-');
      return { month: `${dd}/${m}`, energy: d.energy, yr: d.irradiation!, yf: k.yf, pr: k.pr, prtc: d.tempFactor ? k.pr / d.tempFactor : null, cf: k.cf };
    });
    const energy = scope.reduce((s, d) => s + d.energy, 0);
    const irr = scope.reduce((s, d) => s + d.irradiation!, 0);
    const tcIrr = scope.reduce((s, d) => s + d.irradiation! * (d.tempFactor ?? 1), 0);
    const k = plantIndicators(energy, irr);
    return { rows, energy, yr: irr, yf: k.yf, pr: k.pr, prtc: tcIrr ? energy / PLANT_KWP / tcIrr : null, cf: energy / (PLANT_KWP * 24 * scope.length), real: true };
  }, [sim, realQ.data]);

  const dcEnergy = dcQ.every(q => q.data) ? dcQ.reduce((s, q) => s + (q.data!.channels.filter(c => c.type === 'mppt').reduce((a, c) => a + c.energy, 0)), 0) : null;
  const losses = data.real && dcEnergy ? yieldLosses(data.yr, dcEnergy / PLANT_KWP, data.yf) : null;
  const inv = (invQ.data?.rows ?? []).filter(r => r.energy != null).map(r => {
    const kwp = INV_NOMINAL[r.inverterId] ?? 35; const yf = r.energy! / kwp;
    return { id: r.inverterId, energy: r.energy!, yf, pr: data.real && data.yr ? yf / data.yr : null };
  });
  const maxYf = Math.max(0, ...inv.map(i => i.yf));
  const rows = data.rows;

  return (
    <Page>
      <PeriodPicker period={period} date={date} onPeriod={setPeriod} onDate={setDate} />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <MetricCard label="PR" value={pct(data.pr)} unit="%" color="cyan" sub="Performance Ratio" />
        <MetricCard label="PRtc" value={pct(data.prtc)} unit={data.prtc == null ? '' : '%'} color="green" sub="Corrigido a 25 °C" tooltip="PR sem o efeito do calor nos módulos: temperatura de célula pelo modelo NOCT (45 °C) e coeficiente −0,4 %/°C, ponderados pela irradiância de cada 15 min." />
        <MetricCard label="Yf" value={data.yf.toFixed(2)} unit="kWh/kWp" color="green" sub="Yield final" />
        <MetricCard label="Yr" value={data.yr.toFixed(2)} unit="h" color="amber" sub="Yield de referência" />
        <MetricCard label="Energia AC" value={energyParts(data.energy).value} unit={energyParts(data.energy).unit} color="green" sub="Período selecionado" />
        <MetricCard label="Fat. Capacidade" value={(data.cf * 100).toFixed(1)} unit="%" color="dim" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <SectionHeader>PR e PRtc</SectionHeader>
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-gen" />≥ 80%</span>
            <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-irr" />75–80%</span>
            <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-crit" />&lt; 75%</span>
            <span className="flex items-center gap-1"><i className="h-0.5 w-3 bg-foreground" />PRtc</span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <ComposedChart data={rows} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="month" tickFormatter={axisDate} interval={axisInterval(rows.length)} tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis domain={[0, (m: number) => Math.max(1, m)]} tick={AXIS} tickLine={false} axisLine={false} tickFormatter={v => `${(v * 100).toFixed(0)}%`} width={40} />
            <Tooltip cursor={false} content={<ChartTooltip formatter={(v: number, n: string) => [`${(v * 100).toFixed(1)}%`, n]} colorFor={prColor} />} />
            <Bar dataKey="pr" name="PR" radius={[2, 2, 0, 0]} maxBarSize={40} isAnimationActive={false} activeBar={{ fillOpacity: 1, stroke: 'var(--foreground)', strokeWidth: 1.5 }}>
              {rows.map(r => <Cell key={r.month} fill={BAND_COLOR[prBand(r.pr)]} fillOpacity={0.8} />)}
            </Bar>
            <Line dataKey="prtc" name="PRtc" stroke="var(--foreground)" strokeWidth={1.5} dot={{ r: 2 }} connectNulls isAnimationActive={false} />
            <ReferenceLine y={PR_TARGET} stroke="var(--irr)" strokeWidth={1.5} strokeDasharray="6 4" label={{ value: 'Meta 80%', position: 'insideTopLeft', fontSize: 11, fill: 'var(--irr)' }} />
          </ComposedChart>
        </ResponsiveContainer>
      </Card>

      <Card className="p-5">
        <SectionHeader>Energia gerada</SectionHeader>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={rows} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="month" tickFormatter={axisDate} interval={axisInterval(rows.length)} tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} width={40} tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`} />
            <Tooltip cursor={false} content={<ChartTooltip formatter={(v: number) => [fmtEnergy(v), 'Energia AC']} />} />
            <Bar activeBar={{ fillOpacity: 1, stroke: 'var(--foreground)', strokeWidth: 1.5 }} isAnimationActive={false} dataKey="energy" fill="var(--gen)" fillOpacity={0.8} radius={[2, 2, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-1.5"><SectionHeader className="flex-1">Perdas de rendimento</SectionHeader><InfoTip text="IEC 61724-1: Yr = Yf + Lc + Lu, em horas de sol pleno (1 h = 1 kWh/m²). A parcela de Yf sobre Yr é o PR." /></div>
          {!losses ? <div className="py-6 text-center text-[12px] text-muted-foreground">Sem medições DC neste período.</div> : <>
            <div className="flex h-6 overflow-hidden rounded-md">
              <div className="bg-gen" style={{ width: `${losses.yfShare * 100}%` }} title="Yf" />
              <div className="bg-irr" style={{ width: `${losses.lcShare * 100}%` }} title="Lc" />
              <div className="bg-crit" style={{ width: `${losses.luShare * 100}%` }} title="Lu" />
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2 text-[11px]">
              {[['Yr', data.yr, 1, 'text-foreground'], ['Yf', data.yf, losses.yfShare, 'text-gen'], ['Lc', losses.lc, losses.lcShare, 'text-irr'], ['Lu', losses.lu, losses.luShare, 'text-crit']].map(([l, v, s, c]) => (
                <div key={l as string}><div className="flex items-center gap-1 text-muted-foreground">{l as string}<InfoTip text={LOSS_INFO[l as string] ?? ""} /></div><div className={`font-mono text-[13px] ${c}`}>{(v as number).toFixed(2)} h</div><div className="text-muted-foreground">{((s as number) * 100).toFixed(1)}%</div></div>
              ))}
            </div>
          </>}
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center gap-1.5"><SectionHeader className="flex-1">Desempenho por inversor</SectionHeader><InfoTip text="Yf (kWh/kWp): energia de cada inversor dividida pela sua potência instalada (INV01–INV03: 35 kWp; INV04: 14 kWp). PR = Yf ÷ Yr da estação meteorológica. A barra é proporcional ao melhor inversor do período e a cor segue as faixas de PR." /></div>
          {!inv.length ? <div className="py-6 text-center text-[12px] text-muted-foreground">Sem dados dos inversores neste período.</div> : (
            <div className="space-y-2.5">
              {inv.map(i => (
                <div key={i.id} className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-3 text-[12px]">
                  <span className="font-mono text-foreground">{i.id}</span>
                  <div className="h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full" style={{ width: `${maxYf ? (i.yf / maxYf) * 100 : 0}%`, background: i.pr == null ? 'var(--data)' : BAND_COLOR[prBand(i.pr)] }} /></div>
                  <span className="font-mono text-muted-foreground"><span className="text-foreground">{i.yf.toFixed(2)}</span> kWh/kWp · PR {pct(i.pr)}%</span>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-1.5"><SectionHeader className="flex-1">Participação na geração</SectionHeader><InfoTip text="Parcela da energia da usina entregue por cada inversor no período, comparada à cota esperada pela potência instalada (35 kWp = 29,4%; 14 kWp = 11,8%)." /></div>
          {!inv.length ? <div className="py-6 text-center text-[12px] text-muted-foreground">Sem dados dos inversores neste período.</div> : (() => {
            const total = inv.reduce((a, i) => a + i.energy, 0);
            const pie = inv.map(i => ({ name: i.id, value: i.energy, share: total ? i.energy / total : 0, quota: (INV_NOMINAL[i.id] ?? 35) / PLANT_KWP }));
            return (
              <div className="flex items-center gap-4">
                <div className="h-[140px] w-[140px] shrink-0">
                  <PieChart width={140} height={140}>
                    <Pie data={pie} dataKey="value" nameKey="name" innerRadius={38} outerRadius={64} paddingAngle={2} stroke="none" isAnimationActive={false}>
                      {pie.map(p => <Cell key={p.name} fill={INV_COLOR[p.name] ?? 'var(--data)'} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [`${fmtEnergy(v)} · ${((v / total) * 100).toFixed(1)}%`, n]} colorFor={e => INV_COLOR[String(e.name)]} />} />
                  </PieChart>
                </div>
                <div className="flex-1 space-y-1.5 text-[12px]">
                  {pie.map(p => (
                    <div key={p.name} className="flex items-center gap-2">
                      <i className="h-2 w-2 rounded-full" style={{ background: INV_COLOR[p.name] }} />
                      <span className="font-mono text-foreground">{p.name}</span>
                      <span className="ml-auto font-mono" style={{ color: INV_COLOR[p.name] }}>{(p.share * 100).toFixed(1)}%</span>
                      <span className="w-14 text-right font-mono text-muted-foreground">/ {(p.quota * 100).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </Card>
      </div>

    </Page>
  );
}
