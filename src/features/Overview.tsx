import { hourTicks } from '@/lib/date-format';
import { energyParts, fmtEnergy } from '@/lib/energy-format';
import { DatePeriodSelector, weekLabel, periodRange, type DateGranularity } from '@/components/DatePeriodSelector';
import { getHistorySeries } from '@/data/history';
import { getPeriodData } from '@/lib/period-data';
import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getInverterPeriod } from '@/lib/inverter.functions';
import { ComposedChart, Area, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { INV_STATUS, getDayData, getDailySummary } from '@/data/simulatedData';
import { MetricCard, StatusBadge, Page, Card } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { RevenueIndicator } from '@/components/RevenueIndicator';
import { WeatherForecast } from '@/components/WeatherForecast';
import { MetricSkeleton, ChartSkeleton } from '@/components/PageSkeleton';
import { plantRealDayOptions } from '@/lib/plant-real';
import { usePlantRealDay, plantIndicators, estimateModuleTemp, expectedPower, INV_NOMINAL } from '@/lib/plant-real';

const TODAY = '2026-10-21';
function formatDatePT(dateStr: string) {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

function computeRealView(real: ReturnType<typeof usePlantRealDay>, simSummary: ReturnType<typeof getDailySummary>) {
    if (!real) return null;
    const ghiByTime = new Map(real.weather.map(w => [w.time, w]));
    // Ambos em 15 min: potência = média do bloco de 15 min; irradiância = medição real da estação.
    const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
    const slot = (m: number) => { const s = Math.floor(m / 15) * 15; return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
    const pacBy = new Map<string, number[]>();
    for (const p of real.series) {
      if (p.pac == null) continue;
      const k = slot(mins(p.time));
      (pacBy.get(k) ?? pacBy.set(k, []).get(k)!).push(p.pac);
    }
    const chart = Array.from({ length: 96 }, (_, i) => {
      const time = slot(i * 15);
      const arr = pacBy.get(time);
      const w = ghiByTime.get(time);
      const ghi = w?.ghi;
      const modeled = w && w.ghi != null && w.tamb != null ? +expectedPower(w.ghi, w.tamb).toFixed(2) : undefined;
      return { time, pac: arr?.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0, modeled, ghi1: ghi ?? undefined, ghi2: w?.ghi2 ?? undefined };
    });
    const ghis = real.weather.map(w => w.ghi).filter((v): v is number => v !== null);
    const irradiation = ghis.reduce((a, g) => a + g * 0.25, 0) / 1000;
    const sumInv = ['INV01','INV02','INV03','INV04'].reduce((a, id) => a + (real.energy[id] ?? 0), 0);
    const energy = real.energy['USINA'] ?? sumInv;
    const ind = plantIndicators(energy, irradiation);
    const tmods = real.weather.filter(w => w.ghi !== null && w.tamb !== null).map(w => estimateModuleTemp(w.tamb!, w.ghi!));
    const tambs = real.weather.map(w => w.tamb).filter((v): v is number => v !== null);
    const sunny = real.series.filter(p => (ghiByTime.get(p.time)?.ghi ?? 0) > 50);
    const avail = sunny.length ? sunny.reduce((a, p) => a + Object.values(p.inv).filter(s => (s.pac ?? 0) > 0).length / 4, 0) / sunny.length * 100 : 0;
    const peaks = Object.fromEntries(['INV01','INV02','INV03','INV04'].map(id => [id, Math.max(0, ...real.series.map(p => p.inv[id]?.pac ?? 0))]));
    const summary = {
      ...simSummary, totalEnergy: energy, peakPac: Math.max(0, ...real.series.map(p => p.pac ?? 0)), peakGhi: Math.round(Math.max(0, ...ghis)),
      maxTmod: tmods.length ? Math.max(...tmods) : 0, avgTamb: tambs.length ? +(tambs.reduce((a,b)=>a+b,0)/tambs.length).toFixed(1) : 0,
      pr: ind.pr, yf: ind.yf, yr: ind.yr, cf: ind.cf, availability: avail,
      cloudFactor: ind.yr > 0 ? +Math.min(1, ind.yr / 6.5).toFixed(2) : 0, inv3Warning: false,
    };
    return { chart, summary, peaks };
}

export default function Overview() {
  const [date, setDate] = useState(TODAY);
  const [granularity, setGranularity] = useState<DateGranularity>('day');
  const real = usePlantRealDay(date, granularity === 'day');
  const realQ = useQuery({ ...plantRealDayOptions(date), enabled: granularity === 'day' });
  const simSummary = useMemo(() => {
    const daily = getDailySummary(date);
    if (granularity === 'day') return daily;
    const period = getPeriodData(granularity === 'week' ? 'semana' : granularity === 'month' ? 'mes' : granularity === 'year' ? 'ano' : 'todos', date);
    const rows = getHistorySeries(granularity, date);
    return { ...daily, totalEnergy: period.energy, pr: period.pr, yf: period.yf, yr: period.yr, cf: period.cf, availability: period.availability, peakPac: Math.max(...rows.map(r => r.pac)), peakGhi: Math.max(...rows.map(r => r.ghi1)), maxTmod: Math.max(...rows.map(r => r.tmod)), avgTamb: +(rows.reduce((a,r) => a+r.tamb,0)/rows.length).toFixed(1) };
  }, [date, granularity]);
  const realView = useMemo(() => computeRealView(real, simSummary), [real, simSummary]);
  const prevDate = useMemo(() => { const [yy = 2026, mm = 1, dd = 1] = date.split('-').map(Number); return new Date(Date.UTC(yy, mm - 1, dd - 1)).toISOString().slice(0, 10); }, [date]);
  const prevReal = usePlantRealDay(prevDate, granularity === 'day' && !!real);
  const prevSim = useMemo(() => getDailySummary(prevDate), [prevDate]);
  const prevRealView = useMemo(() => computeRealView(prevReal, prevSim), [prevReal, prevSim]);
  const summary = realView?.summary ?? simSummary;
  const trends = useMemo(() => {
    if (realView) {
      if (!prevRealView) return null;
      const pp = prevRealView.summary;
      const pc = (a: number, b: number) => b ? ((a - b) / b) * 100 : null;
      return { energy: pc(summary.totalEnergy, pp.totalEnergy), pac: pc(summary.peakPac, pp.peakPac), ghi: pc(summary.peakGhi, pp.peakGhi), tmod: pc(summary.maxTmod, pp.maxTmod), pr: pc(summary.pr, pp.pr), av: pc(summary.availability, pp.availability) };
    }
    if (granularity === 'all') return null;
    const [y = 2026, m = 1, d = 1] = date.split('-').map(Number);
    const prev = granularity === 'day' ? new Date(Date.UTC(y, m - 1, d - 1)) : granularity === 'week' ? new Date(Date.UTC(y, m - 1, d - 7)) : granularity === 'month' ? new Date(Date.UTC(y, m - 2, 1)) : new Date(Date.UTC(y - 1, 0, 1));
    const pd = prev.toISOString().slice(0, 10);
    if (pd < '2022-01-01') return null;
    const p = granularity === 'day' ? getDailySummary(pd) : (() => { const per = getPeriodData(granularity === 'week' ? 'semana' : granularity === 'month' ? 'mes' : 'ano', pd); const rows = getHistorySeries(granularity, pd); return { totalEnergy: per.energy, pr: per.pr, availability: per.availability, peakPac: Math.max(...rows.map(r => r.pac)), peakGhi: Math.max(...rows.map(r => r.ghi1)), maxTmod: Math.max(...rows.map(r => r.tmod)) }; })();
    const pct = (a: number, b: number) => b ? ((a - b) / b) * 100 : null;
    return { energy: pct(summary.totalEnergy, p.totalEnergy), pac: pct(summary.peakPac, p.peakPac), ghi: pct(summary.peakGhi, p.peakGhi), tmod: pct(summary.maxTmod, p.maxTmod), pr: pct(summary.pr, p.pr), av: pct(summary.availability, p.availability) };
  }, [date, granularity, summary, realView, prevRealView]);
  const trendLabel = granularity === 'day' ? 'vs dia anterior' : granularity === 'week' ? 'vs semana anterior' : granularity === 'month' ? 'vs mês anterior' : 'vs ano anterior';
  const chartData = useMemo(() => realView ? realView.chart : granularity === 'day' ? getDayData(date) : getHistorySeries(granularity, date), [date, granularity, realView]);
  const periodLabel = granularity === 'all' ? '2022 — 2026' : granularity === 'week' ? weekLabel(date) : granularity === 'year' ? date.slice(0,4) : granularity === 'month' ? date.slice(0,7) : formatDatePT(date);
  const xInterval = chartData.length > 40 ? 7 : chartData.length > 16 ? 3 : 0;


  const [ghiSensor, setGhiSensor] = useState<'ghi1' | 'ghi2'>('ghi1');
  const range = periodRange(granularity, date);
  const invPeriod = useQuery({ queryKey: ['inverters', 'period', range.start, range.end], queryFn: () => getInverterPeriod({ data: range }), enabled: granularity !== 'day', staleTime: 300_000 });
  const invRows = invPeriod.data?.rows ?? [];
  const invTotal = invRows.reduce((a, r) => a + (r.energy ?? 0), 0);
  const nDays = Math.max(1, ...invRows.map(r => r.days));
  const isDay = granularity === 'day';
  const prevQ = useQuery({ ...plantRealDayOptions(prevDate), enabled: isDay && !!real });
  const loading = (isDay && (realQ.isPending || (!!real && prevQ.isPending))) || (!isDay && invPeriod.isPending);
  const inv3Status = summary.inv3Warning ? 'warning' : 'normal';

  return (
    <Page>
      {/* Date picker row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-end gap-3">
          <DatePeriodSelector granularity={granularity} date={date} onGranularityChange={setGranularity} onDateChange={setDate}/>
          <div className="min-w-0 shrink"><RevenueIndicator energyKwh={summary.totalEnergy}/></div>
        </div>
        {/* Weather forecast */}
        <div className="min-w-0 max-w-full shrink"><WeatherForecast date={granularity === 'day' ? date : undefined} /></div>
      </div>

      {loading ? <OverviewSkeleton /> : <>
      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <MetricCard
          label={granularity === 'day' ? 'Energia do Dia' : 'Energia AC'}
          value={energyParts(summary.totalEnergy).value}
          unit={energyParts(summary.totalEnergy).unit}
          color="green"
          sub={granularity === 'day' ? 'Total do dia' : 'Período selecionado'}
        trend={trends?.energy} trendLabel={trendLabel} />
        <MetricCard
          label="Potência Pico"
          value={summary.peakPac.toFixed(1)}
          unit="kW"
          color="green"
          sub={granularity === 'day' ? 'Máxima do dia' : 'Máxima do período'}
        trend={trends?.pac} trendLabel={trendLabel} />
        <MetricCard
          label="GHI Pico"
          value={summary.peakGhi}
          unit="W/m²"
          color="amber"
          sub="LPPYRA02"
        trend={trends?.ghi} trendLabel={trendLabel} />
        <MetricCard
          label={realView ? 'Temp. Módulo Máx. (est.)' : 'Temp. Módulo Máx.'}
          value={summary.maxTmod.toFixed(1)}
          unit="°C"
          color="amber"
          sub={`T. amb. média: ${summary.avgTamb}°C`}
        trend={trends?.tmod} trendLabel={trendLabel} />
        <MetricCard
          label={granularity === 'day' ? 'PR do Dia' : 'PR'}
          value={(summary.pr * 100).toFixed(1)}
          unit="%"
          color="cyan"
          sub="Performance Ratio"
        trend={trends?.pr} trendLabel={trendLabel} />
        <MetricCard
          label="Disponibilidade"
          value={summary.availability.toFixed(1)}
          unit="%"
          color="cyan"
          sub={granularity === 'day' ? 'No dia' : 'No período'}
        trend={trends?.av} trendLabel={trendLabel} />
      </div>

      {/* Power and irradiance — separate charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <div className="font-display font-medium text-[14px] text-foreground">
                Potência AC — {periodLabel}
              </div>
              <div className="text-[12px] text-muted-foreground mt-0.5">
                {realView ? 'Medição real dos inversores · 15 min' : granularity === 'day' ? 'Agregado em 15 min' : 'Agregado por período'}
              </div>
            </div>
            <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="w-3 h-0.5 bg-gen inline-block" />Medida (kW)
              {granularity === 'day' && <><span className="ml-2 w-3 border-t-2 border-dashed border-purple inline-block" />Esperada (modelo)</>}
            </span>
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <ComposedChart syncId="overview" data={chartData} margin={{ top: 4, right: 12, bottom: 6, left: 0 }}>
              <defs>
                <linearGradient id="pacFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--gen)" stopOpacity={0.26} />
                  <stop offset="100%" stopColor="var(--gen)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} {...(granularity === 'day' ? { ticks: hourTicks(chartData as Record<string, unknown>[]), interval: 0 } : { interval: xInterval })} tickMargin={8} />
              <YAxis domain={[0, 'auto']} tickCount={5} allowDecimals={false} width={44} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
              <Tooltip
                cursor={granularity === "day" ? undefined : false}
                content={<ChartTooltip
                  formatter={(v: number, n: string) => [`${v.toFixed(2)} kW`, n === 'modeled' ? 'Geração esperada (modelo)' : 'Potência AC medida']}
                  labelFormatter={label => granularity === 'day' ? `Horário: ${label}` : `Período: ${label}`}
                />}
              />
              {granularity === 'day'
                ? <Area type="monotone" dataKey="pac" name="pac" stroke="var(--gen)" strokeWidth={2} fill="url(#pacFill)" dot={false} isAnimationActive={false} /> : null}
              {granularity === 'day' && <Line type="monotone" dataKey="modeled" name="modeled" connectNulls stroke="var(--purple)" strokeWidth={1.75} strokeDasharray="5 4" dot={false} isAnimationActive={false} />}
              {granularity === 'day' ? null
                : <Bar dataKey="pac" name="pac" fill="var(--gen)" radius={[3, 3, 0, 0]} maxBarSize={48} isAnimationActive={false} activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} fillOpacity={0.75} />}
            </ComposedChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <div className="font-display font-medium text-[14px] text-foreground">
                Irradiância GHI — {periodLabel}
              </div>
              <div className="text-[12px] text-muted-foreground mt-0.5">
                {realView ? 'Estação meteorológica · 15 min · W/m²' : granularity === 'day' ? 'Agregado em 15 min · W/m²' : 'Média do período · W/m²'}
              </div>
            </div>
            {granularity === 'day' ? <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="w-3 h-0.5 bg-irr inline-block" />LPPYRA02
              <span className="ml-2 w-3 h-0.5 bg-alert inline-block" />LPNET14
            </span> : <div role="radiogroup" aria-label="Sensor" className="flex shrink-0 gap-1 rounded-md border border-border p-0.5 text-[11px]">
              {([['ghi1', 'LPPYRA02', 'bg-irr'], ['ghi2', 'LPNET14', 'bg-alert']] as const).map(([k, l, c]) => <button key={k} type="button" role="radio" aria-checked={ghiSensor === k} onClick={() => setGhiSensor(k)} className={`flex items-center gap-1.5 rounded px-2 py-1 ${ghiSensor === k ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground'}`}><span className={`w-3 h-0.5 inline-block ${c}`} />{l}</button>)}
            </div>}
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <ComposedChart syncId="overview" data={chartData} margin={{ top: 4, right: 12, bottom: 6, left: 0 }}>
              <defs>
                <linearGradient id="ghiFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--irr)" stopOpacity={0.26} />
                  <stop offset="100%" stopColor="var(--irr)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} {...(granularity === 'day' ? { ticks: hourTicks(chartData as Record<string, unknown>[]), interval: 0 } : { interval: xInterval })} tickMargin={8} />
              <YAxis domain={[0, 'auto']} tickCount={5} allowDecimals={false} width={48} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
              <Tooltip
                cursor={granularity === "day" ? undefined : false}
                content={<ChartTooltip
                  formatter={(v: number, n: string) => [`${v.toFixed(0)} W/m²`, n === 'ghi2' ? 'GHI LPNET14' : 'GHI LPPYRA02']}
                  labelFormatter={label => granularity === 'day' ? `Horário: ${label}` : `Período: ${label}`}
                />}
              />
              {granularity === 'day'
                ? <Line type="monotone" dataKey="ghi1" name="ghi1" connectNulls stroke="var(--irr)" strokeWidth={1.8} dot={false} isAnimationActive={false} /> : null}
              {granularity === 'day' ? <Line type="monotone" dataKey="ghi2" name="ghi2" connectNulls stroke="var(--alert)" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                : ghiSensor !== 'ghi2' ? null : <Bar dataKey="ghi2" name="ghi2" fill="var(--alert)" radius={[3, 3, 0, 0]} maxBarSize={48} isAnimationActive={false} activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} fillOpacity={0.75} />}
              {granularity === 'day' || ghiSensor !== 'ghi1' ? null
                : <Bar dataKey="ghi1" name="ghi1" fill="var(--irr)" radius={[3, 3, 0, 0]} maxBarSize={48} isAnimationActive={false} activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} fillOpacity={0.75} />}
            </ComposedChart>
          </ResponsiveContainer>
        </Card>
      </div>


      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Inverter status */}
        <Card className="p-5">
          <div className="font-display font-medium text-[13px] text-foreground mb-3">
            {isDay ? `Status dos Inversores — ${formatDatePT(date)}` : `Geração por Inversor — ${periodLabel}`}
          </div>
          {!isDay ? (
            <div className="space-y-2">
              {invPeriod.isLoading ? <div className="text-[12px] text-muted-foreground py-6 text-center">Carregando…</div>
                : !invTotal ? <div className="text-[12px] text-muted-foreground py-6 text-center">Sem dados dos inversores neste período.</div>
                : invRows.map(r => {
                  const share = r.energy ? (r.energy / invTotal) * 100 : 0;
                  const kwp = INV_NOMINAL[r.inverterId] ?? 35;
                  const yf = r.energy && r.days ? r.energy / kwp / r.days : null;
                  return (
                    <div key={r.inverterId} className="py-2 border-b border-border last:border-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-md bg-secondary flex items-center justify-center text-[11px] font-mono font-medium text-foreground">{r.inverterId.replace('INV', '')}</div>
                          <div>
                            <div className="text-[13px] font-medium text-foreground">{r.inverterId}</div>
                            <div className="text-[11px] text-muted-foreground">{kwp} kW nominal · {yf !== null ? `${yf.toFixed(2)} kWh/kWp/dia` : '—'}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-[13px] text-foreground">{r.energy !== null ? fmtEnergy(r.energy) : '—'}</div>
                          <div className="text-[11px] text-muted-foreground">{share.toFixed(1)} % do total</div>
                        </div>
                      </div>
                      <div className="mt-1.5 h-1 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary" style={{ width: `${share}%` }} /></div>
                    </div>
                  );
                })}
            </div>
          ) : (
          <div className="space-y-2">
            {INV_STATUS.map(inv => {
              const status = realView ? ((realView.peaks[inv.id] ?? 0) < (INV_NOMINAL[inv.id] ?? 35) * 0.4 ? 'warning' : 'normal') : inv.id === 'INV03' ? inv3Status : inv.status as 'normal' | 'warning';
              const pac = realView ? realView.peaks[inv.id] ?? 0 : inv.id === 'INV03' && summary.inv3Warning
                ? +(inv.pac * 0.88).toFixed(1)
                : inv.pac;
              return (
                <div key={inv.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-md bg-secondary flex items-center justify-center text-[11px] font-mono font-medium text-foreground">
                      {inv.id.replace('INV', '')}
                    </div>
                    <div>
                      <div className="text-[13px] font-medium text-foreground">{inv.id}</div>
                      <div className="text-[11px] text-muted-foreground">{inv.id === 'INV04' ? '14 kW' : '35 kW'} nominal</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="font-mono text-[13px] text-foreground">{pac.toFixed(1)} kW</div>
                      <div className="text-[11px] text-muted-foreground">pico do dia</div>
                    </div>
                    <StatusBadge status={status} />
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </Card>

        {/* Daily highlights */}
        <Card className={isDay ? 'p-5' : 'p-5 lg:relative lg:flex lg:flex-col'}>
          <div className="font-display font-medium text-[13px] text-foreground mb-3">{isDay ? 'Indicadores do Dia' : `Indicadores do Período — ${periodLabel}`}</div>
          <div className={isDay ? 'space-y-3 max-h-[208px] overflow-y-auto pr-1' : 'space-y-3 max-h-[208px] overflow-y-auto pr-1 lg:max-h-none lg:absolute lg:inset-x-5 lg:bottom-5 lg:top-[52px]'}>
            {(isDay ? [
              { label: 'Yield Final (Yf)', value: `${summary.yf.toFixed(2)} kWh/kWp`, note: 'Energia específica do dia' },
              { label: 'Yield de Referência (Yr)', value: `${summary.yr.toFixed(2)} h`, note: 'Recurso solar disponível' },
              { label: 'Fator de Capacidade', value: `${(summary.cf * 100).toFixed(1)} %`, note: 'Energia real / energia máxima teórica' },
              { label: 'Condição Solar', value: summary.cloudFactor >= 0.92 ? 'Céu limpo' : summary.cloudFactor >= 0.80 ? 'Parcialmente nublado' : 'Nublado', note: `Fator de claridade: ${summary.cloudFactor}` },
              { label: 'Irradiação no Plano', value: `${summary.yr.toFixed(2)} kWh/m²`, note: 'Energia solar recebida no período' },
              { label: 'Perdas do Sistema (Yr − Yf)', value: `${Math.max(0, summary.yr - summary.yf).toFixed(2)} h`, note: 'Perdas de captura e do sistema' },
              { label: 'Perdas em Energia', value: fmtEnergy(Math.max(0, summary.yr - summary.yf) * 119), note: 'Equivalente sobre 119 kWp' },
              { label: 'Elevação Térmica do Módulo', value: `${(summary.maxTmod - summary.avgTamb).toFixed(1)} °C`, note: 'T. módulo máx. − T. ambiente média' },
              ...(realView ? [{ label: 'Dispersão entre Inversores', value: (() => { const sp = ['INV01','INV02','INV03'].map(id => realView.peaks[id] ?? 0); const mx = Math.max(...sp); return mx ? `${(((mx - Math.min(...sp)) / mx) * 100).toFixed(1)} %` : '—'; })(), note: 'Diferença de pico entre INV01–INV03 (35 kW)' }] : []),
              ...(realView ? [] : [{ label: 'Geração Acum. Mês', value: '13,42 MWh', note: 'Outubro 2026 parcial' }]),
            ] : [
              { label: 'Yield Final (Yf)', value: `${summary.yf.toFixed(2)} kWh/kWp`, note: 'Energia específica acumulada' },
              { label: 'Yield de Referência (Yr)', value: `${summary.yr.toFixed(2)} h`, note: 'Horas de sol pleno no período' },
              { label: 'Irradiação no Plano', value: `${summary.yr.toFixed(2)} kWh/m²`, note: 'Energia solar recebida no período' },
              { label: 'Performance Ratio', value: `${(summary.pr * 100).toFixed(1)} %`, note: 'PR médio do período' },
              { label: 'Fator de Capacidade', value: `${(summary.cf * 100).toFixed(1)} %`, note: 'Média do período' },
              { label: 'Geração Média Diária', value: invTotal ? fmtEnergy(invTotal / nDays) : '—', note: invTotal ? `Média de ${nDays} dia(s) com dados` : 'Sem dados dos inversores' },
              { label: 'Perdas do Sistema (Yr − Yf)', value: `${Math.max(0, summary.yr - summary.yf).toFixed(2)} h`, note: 'Perdas acumuladas' },
              { label: 'Perdas em Energia', value: fmtEnergy(Math.max(0, summary.yr - summary.yf) * 119), note: 'Equivalente sobre 119 kWp' },
            ]).map(item => (
              <div key={item.label} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                <div>
                  <div className="text-[13px] text-foreground">{item.label}</div>
                  <div className="text-[11px] text-muted-foreground">{item.note}</div>
                </div>
                <div className="font-mono text-[13px] text-foreground">{item.value}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      </>}
    </Page>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Carregando dados">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">{Array.from({ length: 6 }, (_, i) => <MetricSkeleton key={i} />)}</div>
      <div className="grid gap-4 lg:grid-cols-3"><ChartSkeleton className="lg:col-span-2" height={280} /><ChartSkeleton height={280} /></div>
      <div className="grid gap-4 lg:grid-cols-2"><ChartSkeleton height={180} /><ChartSkeleton height={180} /></div>
    </div>
  );
}
