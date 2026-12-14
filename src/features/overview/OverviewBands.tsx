import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueries } from '@tanstack/react-query';
import { Bar, CartesianGrid, ComposedChart, Line, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { Card, SectionHeader, StatusBadge } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { periodRange, type DateGranularity } from '@/components/DatePeriodSelector';
import { axisDate, axisInterval } from '@/lib/date-format';
import { fmtEnergy } from '@/lib/energy-format';
import { goalReport } from '@/lib/goals';
import { useRealDaily, INV_NOMINAL } from '@/lib/plant-real';
import { getInverterPeriod, getInverterDcPeriod, getLatestReadings, INVERTER_IDS } from '@/lib/inverter.functions';
import { getWeatherPeriod } from '@/lib/weather.functions';
import { weatherLocal } from '@/lib/weather-data';
import { buildInsights, stringAnomalies } from '@/lib/overview-insights';
import type { Period } from '@/lib/period-data';

const toPeriod = (g: DateGranularity): Period => g === 'day' ? 'dia' : g === 'week' ? 'semana' : g === 'month' ? 'mes' : g === 'year' ? 'ano' : 'todos';
const n = (v: number | null | undefined, d = 1, u = '') => v == null || !Number.isFinite(v) ? '—' : `${v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d })}${u}`;

function Row({ label, value, note }: { label: string; value: string; note?: string }) {
  return <div className="flex items-center justify-between gap-3 border-b border-border py-2 last:border-0">
    <div><div className="text-[13px] text-foreground">{label}</div>{note && <div className="text-[11px] text-muted-foreground">{note}</div>}</div>
    <div className="font-mono text-[13px] text-foreground">{value}</div>
  </div>;
}

export function OverviewBands({ granularity, date, pr }: { granularity: DateGranularity; date: string; pr: number }) {
  const { start, end } = periodRange(granularity, date);
  const real = useRealDaily();
  const period = toPeriod(granularity);
  const goals = useMemo(() => goalReport(period, date, undefined, real), [period, date, real]);

  const inv = useQuery({ queryKey: ['inverters', 'period', start, end], queryFn: () => getInverterPeriod({ data: { start, end } }), staleTime: 300_000 });
  const dc = useQueries({ queries: INVERTER_IDS.map(id => ({ queryKey: ['inverters', 'dc-period', start, end, id], queryFn: () => getInverterDcPeriod({ data: { start, end, inverterId: id } }), staleTime: 300_000 })) });
  const wx = useQuery({ queryKey: ['overview', 'weather', granularity, date], queryFn: () => getWeatherPeriod({ data: { granularity, date, station: 'EMA_SER_01' } }), staleTime: 300_000 });
  const latest = useQuery({ queryKey: ['overview', 'latest'], queryFn: () => getLatestReadings(), staleTime: 60_000 });

  // O cartão de meteorologia acompanha a altura do cartão de qualidade ao lado,
  // com rolagem interna quando o conteúdo é maior.
  const wxBodyRef = useRef<HTMLDivElement>(null);
  const qualityBodyRef = useRef<HTMLDivElement>(null);
  const [wxBodyMaxH, setWxBodyMaxH] = useState<number>();

  useEffect(() => {
    const body = wxBodyRef.current;
    const quality = qualityBodyRef.current;
    if (!body || !quality) return;
    const wide = window.matchMedia('(min-width: 1024px)');
    const apply = () => setWxBodyMaxH(wide.matches ? quality.getBoundingClientRect().height : undefined);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(quality);
    wide.addEventListener('change', apply);
    return () => { ro.disconnect(); wide.removeEventListener('change', apply); };
  }, []);

  const invRows = inv.data?.rows ?? [];
  const invEnergy = Object.fromEntries(invRows.map(r => [r.inverterId, r.energy]));
  const ranking = [...invRows].filter(r => r.energy != null).sort((a, b) => (b.energy ?? 0) - (a.energy ?? 0));
  const alerts = dc.flatMap((q, i) => q.data ? stringAnomalies(INVERTER_IDS[i]!, q.data.channels) : []);
  const s = wx.data?.summary;
  const valid = s && s.count ? Math.min(100, ((s.stats['air_temp_avg']?.valid ?? 0) / s.count) * 100) : null;
  const realEnergy = invRows.reduce((a, r) => a + (r.energy ?? 0), 0);
  const energy = realEnergy || goals.realized;
  const insights = buildInsights({ pr: pr || null, energy, climateExpected: goals.climate, inverterEnergy: invEnergy, dataValid: valid, stringAlerts: alerts });
  const yf = energy / 119, yr = pr ? yf / pr : null;
  const chartRows = goals.rows;

  return <>
    <Card className="p-5">
      <SectionHeader>Análise rápida do período</SectionHeader>
      <ul className="grid gap-2 md:grid-cols-2">
        {insights.map(it => <li key={it.text} className="flex items-start gap-2 text-[13px] text-foreground">
          {it.tone === 'good' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gen" /> : it.tone === 'warn' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-irr" /> : <Info className="mt-0.5 h-4 w-4 shrink-0 text-data" />}
          {it.text}
        </li>)}
      </ul>
    </Card>

    <section>
      <SectionHeader>Desempenho e Metas</SectionHeader>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <Row label="Performance Ratio" value={n(pr * 100, 1, ' %')} note="PR médio do período" />
          <Row label="Yield Final (Yf)" value={n(yf, 2, ' kWh/kWp')} />
          <Row label="Yield de Referência (Yr)" value={n(yr, 2, ' kWh/m²')} />
          <Row label="Meta planejada" value={fmtEnergy(goals.goal)} note={`${n(goals.achievement, 1, ' %')} atingido`} />
          <Row label="Esperado pelo clima" value={goals.climate == null ? '—' : fmtEnergy(goals.climate)} note="Irradiação medida × PR 80%" />
        </Card>
        <Card className="p-5 lg:col-span-2">
          <div className="mb-3 text-[13px] font-medium text-foreground">Realizado × Meta × Esperado pelo clima</div>
          <ResponsiveContainer width="100%" height={220}>
            <ComposedChart data={chartRows} margin={{ top: 4, right: 12, bottom: 6, left: 0 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tickFormatter={axisDate} interval={axisInterval(chartRows.length)} tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
              <YAxis width={48} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
              <Tooltip cursor={false} content={<ChartTooltip formatter={(v: number, k: string) => [fmtEnergy(v), k === 'realizado' ? 'Realizado' : k === 'meta' ? 'Meta planejada' : 'Esperado pelo clima']} />} />
              <Bar dataKey="realizado" fill="var(--gen)" fillOpacity={0.75} radius={[3, 3, 0, 0]} maxBarSize={48} isAnimationActive={false} activeBar={{ fillOpacity: 1, stroke: 'var(--foreground)', strokeWidth: 1.5 }} />
              <Line dataKey="meta" stroke="var(--data)" strokeWidth={2} dot={chartRows.length === 1} isAnimationActive={false} />
              <Line dataKey="clima" stroke="var(--irr)" strokeWidth={2} strokeDasharray="4 3" dot={chartRows.length === 1} connectNulls isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </section>

    <section>
      <SectionHeader>Inversores e Strings</SectionHeader>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-2 text-[13px] font-medium text-foreground">Ranking de geração no período</div>
          {inv.isLoading ? <div className="text-[12px] text-muted-foreground">Consultando…</div> : ranking.length === 0 ? <div className="text-[12px] text-muted-foreground">Sem medições dos inversores no período.</div> :
            ranking.map((r, i) => {
              const nom = INV_NOMINAL[r.inverterId] ?? 35;
              const spec = (r.energy ?? 0) / nom;
              const best = ranking[0] ? (ranking[0].energy ?? 0) / (INV_NOMINAL[ranking[0].inverterId] ?? 35) : 1;
              return <div key={r.inverterId} className="flex items-center justify-between border-b border-border py-2 last:border-0">
                <div className="flex items-center gap-3"><span className="w-5 font-mono text-[12px] text-muted-foreground">{i + 1}º</span>
                  <div><div className="text-[13px] text-foreground">{r.inverterId}</div><div className="text-[11px] text-muted-foreground">{nom} kW · pico {n(r.peak, 1, ' kW')}</div></div></div>
                <div className="flex items-center gap-3"><div className="text-right"><div className="font-mono text-[13px] text-foreground">{fmtEnergy(r.energy)}</div><div className="text-[11px] text-muted-foreground">{n(spec, 2, ' kWh/kW')}</div></div>
                  <StatusBadge status={best && spec < best * 0.85 ? 'warning' : 'normal'} /></div>
              </div>;
            })}
        </Card>
        <Card className="p-5">
          <div className="mb-2 text-[13px] font-medium text-foreground">Strings com possível anomalia</div>
          {dc.some(q => q.isLoading) ? <div className="text-[12px] text-muted-foreground">Consultando…</div> : alerts.length === 0
            ? <div className="flex items-center gap-2 text-[13px] text-foreground"><CheckCircle2 className="h-4 w-4 text-gen" />Nenhuma string com corrente abaixo do esperado.</div>
            : <div className="flex flex-wrap gap-2">{alerts.map(a => <span key={a} className="rounded-md border border-irr/40 bg-irr/10 px-2 py-1 font-mono text-[12px] text-irr">{a}</span>)}</div>}
          <p className="mt-3 text-[11px] text-muted-foreground">Critério: corrente média abaixo de 70% da mediana das strings do mesmo inversor.</p>
        </Card>
      </div>
    </section>

    <section>
      <SectionHeader>Meteorologia e Qualidade dos dados</SectionHeader>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div ref={wxBodyRef} className="overflow-y-auto pr-1" style={{ maxHeight: wxBodyMaxH }}>
          <Row label="Temperatura ambiente média" value={n(s?.stats['air_temp_avg']?.mean, 1, ' °C')} note={`Mín. ${n(s?.stats['air_temp_avg']?.min, 1, ' °C')} · Máx. ${n(s?.stats['air_temp_avg']?.max, 1, ' °C')}`} />
          <Row label="Umidade relativa média" value={n(s?.stats['humidity_avg']?.mean, 0, ' %')} note={`Mín. ${n(s?.stats['humidity_avg']?.min, 0, ' %')} · Máx. ${n(s?.stats['humidity_avg']?.max, 0, ' %')}`} />
          <Row label="Velocidade do vento média" value={n(s?.stats['wind_speed_avg']?.mean, 1, ' m/s')} note={`Máx. ${n(s?.stats['wind_speed_max']?.max ?? s?.stats['wind_speed_avg']?.max, 1, ' m/s')}`} />
          <Row label="Direção do vento média" value={n(s?.stats['wind_dir_avg']?.mean, 0, '°')} />
          <Row label="Pressão atmosférica média" value={n(s?.stats['pressure_avg']?.mean, 1, ' hPa')} />
          <Row label="Irradiância GHI média diurna" value={n(s?.stats['ghi_pyra_avg']?.mean, 0, ' W/m²')} note={`Pico ${n(s?.stats['ghi_pyra_avg']?.max, 0, ' W/m²')} · LPPYRA02`} />
          <Row label="Temperatura do solo média" value={n(s?.stats['soil_temp_avg']?.mean, 1, ' °C')} />
          <Row label="Precipitação acumulada" value={n(s?.stats['precipitation']?.sum, 1, ' mm')} />
          </div>
        </Card>
        <Card className="p-5">
          <div ref={qualityBodyRef}>
          <Row label="Leituras meteorológicas" value={s ? s.count.toLocaleString('pt-BR') : '—'} note="Blocos de 15 min no período" />
          <Row label="Leituras válidas de irradiância" value={n(valid, 0, ' %')} />
          <Row label="Diferença entre piranômetros" value={n(s?.sensorMae, 1, ' W/m²')} note="LPPYRA02 × LPNET14 (erro médio)" />
          <Row label="Última leitura da estação" value={latest.data?.weather ? weatherLocal(latest.data.weather) : '—'} />
          <Row label="Última leitura dos inversores" value={latest.data?.inverters ? weatherLocal(latest.data.inverters) : '—'} />
          </div>
        </Card>
      </div>
    </section>

  </>;
}
