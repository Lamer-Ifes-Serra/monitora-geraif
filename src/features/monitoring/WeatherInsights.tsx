import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LineChart, Line, ReferenceLine } from 'recharts';
import { Card, InfoTip } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { getWeatherDailyQuality, type WeatherDailyQuality } from '@/lib/weather.functions';
import { weatherLocal, type WeatherSearch, type WeatherRow } from '@/lib/weather-data';

const LAT = -20.197 * Math.PI / 180; // Serra/ES
const MONTHS = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const tick = { fontSize: 10, fill: 'var(--muted-foreground)' };
const fmt = (v: number | null | undefined, d = 1) => v == null || !Number.isFinite(v) ? '—' : v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Irradiação extraterrestre diária no plano horizontal (kWh/m²), Duffie & Beckman. */
export function extraterrestrial(day: string) {
  const d = new Date(`${day}T12:00:00Z`);
  const n = Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400000);
  const dec = 23.45 * Math.PI / 180 * Math.sin(2 * Math.PI * (284 + n) / 365);
  const ws = Math.acos(-Math.tan(LAT) * Math.tan(dec));
  return 24 / Math.PI * 1.367 * (1 + 0.033 * Math.cos(2 * Math.PI * n / 365)) * (Math.cos(LAT) * Math.cos(dec) * Math.sin(ws) + ws * Math.sin(LAT) * Math.sin(dec));
}
export function kt(row: WeatherDailyQuality) { const h = row.h_pyra ?? row.h_net; return h == null || row.v_pyra + row.v_net < 48 ? null : h / extraterrestrial(row.day); }
/** Irradiância extraterrestre horizontal instantânea (W/m²) no meio do bloco de 15 min. */
function g0(utc: string) {
  const t = Date.parse(utc) - 7.5 * 60000; const d = new Date(t);
  const n = Math.floor((t - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400000);
  const dec = 23.45 * Math.PI / 180 * Math.sin(2 * Math.PI * (284 + n) / 365);
  const solarH = d.getUTCHours() + d.getUTCMinutes() / 60 + (-40.22) / 15; // tempo solar aproximado
  const w = (solarH - 12) * 15 * Math.PI / 180;
  return 1367 * (1 + 0.033 * Math.cos(2 * Math.PI * n / 365)) * (Math.cos(LAT) * Math.cos(dec) * Math.cos(w) + Math.sin(LAT) * Math.sin(dec));
}
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : null;
const hourLabel = (utc: string) => weatherLocal(utc, true).slice(0, 5);
const ktClass = (k: number) => k >= 0.6 ? { label: 'Limpo', color: 'var(--irr)' } : k >= 0.35 ? { label: 'Parcial', color: 'var(--data)' } : { label: 'Nublado', color: 'var(--muted-foreground)' };

function useDaily(search: WeatherSearch, station: string) {
  return useQuery({ queryKey: ['weather-daily-quality', search.granularity, search.date, station], queryFn: () => getWeatherDailyQuality({ data: { granularity: search.granularity, date: search.date, station } }), staleTime: 60000 });
}
function Head({ title, info }: { title: string; info: string }) {
  return <div className="mb-3 flex items-start justify-between gap-2"><h2 className="font-display text-sm font-medium">{title}</h2><InfoTip text={info}/></div>;
}
const Loading = () => <div className="py-10 text-center text-[12px] text-muted-foreground">Consultando…</div>;

function group(rows: WeatherDailyQuality[], granularity: WeatherSearch['granularity']) {
  if (granularity === 'day' || granularity === 'week' || granularity === 'month') return rows.map(r => ({ x: r.day.slice(8, 10) + '/' + r.day.slice(5, 7), LPPYRA02: r.h_pyra, LPNET14: r.h_net }));
  const map = new Map<string, { x: string; LPPYRA02: number; LPNET14: number }>();
  for (const r of rows) {
    const k = granularity === 'year' ? MONTHS[Number(r.day.slice(5, 7)) - 1]! : r.day.slice(0, 4);
    const g = map.get(k) ?? { x: k, LPPYRA02: 0, LPNET14: 0 };
    g.LPPYRA02 += r.h_pyra ?? 0; g.LPNET14 += r.h_net ?? 0; map.set(k, g);
  }
  return [...map.values()];
}

export function IrradiationCard({ search, station }: { search: WeatherSearch; station: string }) {
  const q = useDaily(search, station);
  const rows = q.data ?? [];
  const total = rows.reduce((a, r) => a + (r.h_pyra ?? r.h_net ?? 0), 0);
  const days = rows.filter(r => (r.h_pyra ?? r.h_net) != null).length;
  return <Card className="flex min-w-0 flex-col p-5">
    <Head title="Irradiação acumulada" info="Energia solar recebida por metro quadrado: soma das médias de irradiância de 15 minutos × 0,25 h. Total usa o LPPYRA02 (ou o LPNET14 quando ele falta)."/>
    {q.isLoading ? <Loading/> : <>
      <div className="mb-3 grid grid-cols-2 gap-3"><div><div className="text-[11px] text-muted-foreground">Total no período</div><div className="font-mono text-xl">{fmt(total, total >= 100 ? 0 : 2)} <span className="text-xs text-muted-foreground">kWh/m²</span></div></div><div><div className="text-[11px] text-muted-foreground">Média diária</div><div className="font-mono text-xl">{fmt(days ? total / days : null, 2)} <span className="text-xs text-muted-foreground">kWh/m²</span></div></div></div>
      <div className="min-h-[200px] flex-1"><ResponsiveContainer width="100%" height="100%"><BarChart data={group(rows, search.granularity)} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false}/>
        <XAxis dataKey="x" tick={tick} tickLine={false} axisLine={false}/><YAxis tick={tick} tickLine={false} axisLine={false} width={40}/>
        <Tooltip cursor={{ fill: 'var(--secondary)', opacity: 0.4 }} content={<ChartTooltip formatter={(v: number, n: string) => [`${fmt(v, 2)} kWh/m²`, n]}/>}/>
        <Bar dataKey="LPPYRA02" fill="var(--irr)" radius={[3, 3, 0, 0]}/><Bar dataKey="LPNET14" fill="var(--alert)" radius={[3, 3, 0, 0]}/>
      </BarChart></ResponsiveContainer></div>
    </>}
  </Card>;
}

const SENSORS: [keyof WeatherDailyQuality, string][] = [['v_pyra', 'GHI LPPYRA02'], ['v_net', 'GHI LPNET14'], ['v_temp', 'Temperatura'], ['v_hum', 'Umidade'], ['v_wind', 'Vento'], ['v_press', 'Pressão'], ['v_rain', 'Precipitação'], ['v_spf', 'Radiação SPF']];
export function SensorQualityCard({ search, station }: { search: WeatherSearch; station: string }) {
  const q = useDaily(search, station);
  const rows = q.data ?? [];
  const total = rows.reduce((a, r) => a + r.readings, 0);
  return <Card className="p-5">
    <Head title="Disponibilidade dos sensores" info="Porcentagem dos registros recebidos de 15 minutos com valor válido para cada sensor, incluindo zero e leituras noturnas. Os filtros diurnos das análises de radiação não reduzem a disponibilidade de dados. Abaixo de 90% vale verificar o sensor."/>
    {q.isLoading ? <Loading/> : <div className="space-y-2">{SENSORS.map(([k, label]) => {
      const valid = rows.reduce((a, r) => a + (r[k] as number), 0);
      const base = total;
      const pct = base ? Math.min(100, 100 * valid / base) : 0;
      const color = pct >= 95 ? 'var(--gen)' : pct >= 80 ? 'var(--alert)' : 'var(--crit)';
      return <div key={k}><div className="flex justify-between text-[11px]"><span className="text-muted-foreground">{label}</span><span className="font-mono" style={{ color }}>{fmt(pct, 1)}%</span></div><div className="mt-1 h-1.5 rounded-full bg-secondary"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }}/></div></div>;
    })}</div>}
  </Card>;
}

export function PyranometerAgreementCard({ search, station, dayRows }: { search: WeatherSearch; station: string; dayRows?: WeatherRow[] | undefined }) {
  const q = useDaily(search, station);
  const rows = (q.data ?? []).filter(r => r.diff_pct != null);
  const mean = rows.length ? rows.reduce((a, r) => a + r.diff_pct!, 0) / rows.length : null;
  const abs = rows.length ? rows.reduce((a, r) => a + (r.diff_mean ?? 0), 0) / rows.length : null;
  const data = dayRows
    ? dayRows.flatMap(r => { const p = num(r['ghi_pyra_avg']), n = num(r['ghi_net_avg']); return p != null && n != null && p > 50 && n > 50 ? [{ x: hourLabel(r.reading_at), 'Diferença LPNET14 − LPPYRA02': 100 * (n - p) / p }] : []; })
    : rows.map(r => ({ x: r.day.slice(8, 10) + '/' + r.day.slice(5, 7), 'Diferença LPNET14 − LPPYRA02': r.diff_pct }));
  return <Card className="p-5">
    <Head title="Concordância dos piranômetros" info="Diferença média diária do LPNET14 em relação ao LPPYRA02, só com sol forte (ambos acima de 50 W/m²). Uma tendência que cresce com o tempo sugere sujeira ou descalibração; até ±5% é considerado bom."/>
    {q.isLoading ? <Loading/> : rows.length === 0 ? <div className="py-10 text-center text-[12px] text-muted-foreground">Sem horários comparáveis.</div> : <>
      <div className="mb-3 grid grid-cols-2 gap-3"><div><div className="text-[11px] text-muted-foreground">Diferença relativa</div><div className="font-mono text-xl" style={{ color: Math.abs(mean ?? 0) <= 5 ? 'var(--gen)' : 'var(--alert)' }}>{mean != null && mean > 0 ? '+' : ''}{fmt(mean, 1)}%</div></div><div><div className="text-[11px] text-muted-foreground">Diferença absoluta</div><div className="font-mono text-xl">{fmt(abs, 0)} <span className="text-xs text-muted-foreground">W/m²</span></div></div></div>
      {data.length > 1 && <ResponsiveContainer width="100%" height={150}><LineChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false}/>
        <XAxis dataKey="x" tick={tick} tickLine={false} axisLine={false} minTickGap={16}/><YAxis tick={tick} tickLine={false} axisLine={false} width={40} unit="%"/>
        <ReferenceLine y={0} stroke="var(--muted-foreground)" strokeDasharray="3 3"/>
        <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [`${fmt(v, 1)}%`, n]}/>}/>
        <Line isAnimationActive={false} dataKey="Diferença LPNET14 − LPPYRA02" stroke="var(--alert)" strokeWidth={1.6} dot={false}/>
      </LineChart></ResponsiveContainer>}
    </>}
  </Card>;
}

export function ClearnessCard({ search, station, dayRows }: { search: WeatherSearch; station: string; dayRows?: WeatherRow[] | undefined }) {
  const q = useDaily(search, station);
  const rows = (q.data ?? []).map(r => ({ r, k: kt(r) })).filter((v): v is { r: WeatherDailyQuality; k: number } => v.k != null);
  const counts = { Limpo: 0, Parcial: 0, Nublado: 0 } as Record<string, number>;
  const mean = rows.length ? rows.reduce((a, v) => a + v.k, 0) / rows.length : null;
  let data: { x: string; Kt: number }[];
  if (dayRows) {
    // No Dia: Kt de cada bloco de 15 min (sol acima de ~5° de elevação); contagem em horas.
    data = dayRows.flatMap(r => { const g = num(r['ghi_pyra_avg']) ?? num(r['ghi_net_avg']); const e = g0(r.reading_at); return g != null && e > 120 ? [{ x: hourLabel(r.reading_at), Kt: Math.min(1, Math.max(0, g / e)) }] : []; });
    data.forEach(d => { counts[ktClass(d.Kt).label]! += 0.25; });
  } else {
    rows.forEach(v => { counts[ktClass(v.k).label]!++; });
    data = rows.slice(-62).map(v => ({ x: v.r.day.slice(8, 10) + '/' + v.r.day.slice(5, 7), Kt: v.k }));
  }
  const unit = (c: number) => dayRows ? `${c.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} h` : `${c} ${c === 1 ? 'dia' : 'dias'}`;
  return <Card className="p-5">
    <Head title="Índice de claridade (Kt)" info="Kt = irradiação medida ÷ irradiação que chegaria no topo da atmosfera naquele dia, em Serra/ES. Acima de 0,60 o dia é limpo, entre 0,35 e 0,60 parcialmente nublado e abaixo de 0,35 nublado."/>
    {q.isLoading ? <Loading/> : !rows.length ? <div className="py-10 text-center text-[12px] text-muted-foreground">Sem dias completos.</div> : <>
      <div className="mb-3 flex items-end justify-between gap-3"><div><div className="text-[11px] text-muted-foreground">Kt médio</div><div className="font-mono text-xl" style={{ color: ktClass(mean!).color }}>{fmt(mean, 2)}</div></div>
        <div className="flex gap-3 text-[11px]">{(['Limpo', 'Parcial', 'Nublado'] as const).map(l => <div key={l} className="text-right"><div className="text-muted-foreground">{l}</div><div className="font-mono text-foreground">{unit(counts[l]!)}</div></div>)}</div></div>
      {data.length > 1 && <ResponsiveContainer width="100%" height={150}><BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false}/>
        <XAxis dataKey="x" tick={tick} tickLine={false} axisLine={false} minTickGap={16}/><YAxis tick={tick} tickLine={false} axisLine={false} width={32} domain={[0, 1]}/>
        <Tooltip cursor={{ fill: 'var(--secondary)', opacity: 0.4 }} content={<ChartTooltip formatter={(v: number, n: string) => [`${fmt(v, 2)} · ${ktClass(v).label}`, n]}/>}/>
        <Bar dataKey="Kt" radius={[3, 3, 0, 0]}>{data.map(d => <Cell key={d.x} fill={ktClass(d.Kt).color}/>)}</Bar>
      </BarChart></ResponsiveContainer>}
    </>}
  </Card>;
}
