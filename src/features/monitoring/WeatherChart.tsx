import { axisInterval, hourTicks } from '@/lib/date-format';
import { useState } from 'react';
import { Card } from '@/components/geraif';
import { ComposedChart, Line, Bar, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { formatWeather, metricColumn, type WeatherColor, type WeatherMetric, type WeatherPoint, cardinal } from '@/lib/weather-data';

export const WEATHER_COLORS: Record<WeatherColor, string> = { amber: 'var(--irr)', cyan: 'var(--data)', orange: 'var(--alert)', red: 'var(--crit)', green: 'var(--gen)', purple: 'var(--purple)', txt: 'var(--foreground)' };
export type WeatherSeriesView = { avg: boolean; inst: boolean; extremes: boolean };

export function WeatherChart({ title, metrics: allMetrics, rows, view, bars, extra }: { extra?: React.ReactNode; title: string; metrics: WeatherMetric[]; rows: WeatherPoint[]; view: WeatherSeriesView; bars: boolean }) {
  // Em barras (Semana/Mês/Ano/Todos) com vários sensores, mostra só um por vez para não sobrepor.
  const pickable = bars && allMetrics.length > 1;
  const [pick, setPick] = useState(0);
  const metrics = pickable ? [allMetrics[Math.min(pick, allMetrics.length - 1)]!] : allMetrics;
  const axisId = (m: WeatherMetric) => m.key.startsWith('ghi_') ? 'ghi' : m.key;
  const axes = metrics.filter((m, i) => metrics.findIndex(other => axisId(other) === axisId(m)) === i);
  const hasInst = (m: WeatherMetric) => !m.single && m.key !== 'wind_speed' && m.key !== 'wind_dir' && !bars;
  const hasRange = (m: WeatherMetric) => !m.single && !m.circular;
  const fields = (m: WeatherMetric): [string, string][] => m.single ? [['Valor', m.key]] : [
    ...(view.avg ? [['Méd.', `${m.key}_avg`] as [string, string]] : []),
    ...(view.inst && hasInst(m) ? [['Inst.', `${m.key}_inst`] as [string, string]] : []),
    ...(view.extremes && hasRange(m) ? [['Mín.', `${m.key}_min`], ['Máx.', `${m.key}_max`]] as [string, string][] : []),
  ];
  // Pick decimals from the visible value span so neighbouring ticks never print the same label.
  const axisDigits = (m: WeatherMetric) => {
    const keys = metrics.filter(o => axisId(o) === axisId(m)).flatMap(o => o.single ? [o.key] : [`${o.key}_avg`, `${o.key}_min`, `${o.key}_max`, `${o.key}_inst`]);
    const values = rows.flatMap(r => keys.map(k => r[k])).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    if (!values.length) return 1;
    const span = Math.max(...values) - Math.min(...values);
    const step = span / 4;
    return step >= 5 ? 0 : step >= 0.5 ? 1 : step >= 0.05 ? 2 : 3;
  };
  return <Card className="min-w-0 p-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap items-center gap-x-6 gap-y-1"><h2 className="font-display text-sm font-medium">{title}</h2>{extra}</div>{pickable ? <div role="radiogroup" aria-label="Sensor" className="flex gap-1 rounded-md border border-border p-0.5 text-[11px]">{allMetrics.map((m, i) => <button key={m.key} type="button" role="radio" aria-checked={metrics[0] === m} onClick={() => setPick(i)} className={`flex items-center gap-1 rounded px-2 py-1 ${metrics[0] === m ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"}`}><span className="h-2 w-2 rounded-full" style={{ background: WEATHER_COLORS[m.color] }}/>{m.label}</button>)}</div> : <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">{metrics.map(m => <span key={m.key} className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: WEATHER_COLORS[m.color] }}/>{m.label}</span>)}</div>}</div>
    <ResponsiveContainer height={230} title={title}>
      <ComposedChart data={rows} syncId="weather-real" syncMethod="value" margin={{ top: 22, right: 12, bottom: 4, left: 4 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false}/>
        <XAxis dataKey="x" {...(bars ? { interval: axisInterval(rows.length) } : { ticks: hourTicks(rows, 'x'), interval: 0 })} tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false}/>
        {axes.map((m, i) => { const digits = axisDigits(m); return <YAxis key={m.key} yAxisId={axisId(m)} hide={i > 1} orientation={i === 1 ? 'right' : 'left'} width={m.circular ? 62 : 50} domain={m.circular ? [0, 360] : ['auto', 'auto']} allowDecimals={digits > 0} {...(m.circular ? { ticks: [0, 90, 180, 270, 360] } : {})} tickFormatter={(value: number) => m.circular ? `${value}° ${cardinal(value)}` : formatWeather(value, value === 0 ? 0 : digits)} label={m.unit ? { value: m.unit, position: 'top', offset: 10, fill: WEATHER_COLORS[m.color], fontSize: 10 } : ''} tick={{ fontSize: 10, fill: WEATHER_COLORS[m.color] }} tickLine={false} axisLine={false}/>; })}
        <Tooltip cursor={bars ? false : { stroke: 'var(--muted-foreground)' }} content={({ active, payload }) => {
          const row = payload?.[0]?.payload as WeatherPoint | undefined;
          if (!active || !row) return null;
          return <div className="max-w-60 rounded-[6px] bg-popover px-2.5 py-2 text-[12px] shadow-lg"><div className="mb-1 font-mono text-muted-foreground">{row.label}</div>{metrics.map(m => { const f = fields(m); const c = WEATHER_COLORS[m.color]; return f.length ? <div key={m.key} className="mb-1 last:mb-0"><div className="font-medium" style={{ color: c }}>{m.label}{m.unit ? ` (${m.unit})` : ''}</div>{f.map(([name, key]) => <span key={key} className="mr-2 inline-block font-mono text-muted-foreground">{name} <span style={{ color: c }}>{formatWeather(typeof row[key] === 'number' ? row[key] as number : null, m.circular ? 0 : 1)}{m.circular && typeof row[key] === 'number' ? `° (${cardinal(row[key] as number)})` : ''}</span></span>)}</div> : null; })}</div>;
        }}/>
        {metrics.flatMap(m => {
          const color = WEATHER_COLORS[m.color]; const id = axisId(m); const out = [];
          const showAvg = m.single || view.avg;
          if (view.extremes && hasRange(m)) {
            if (bars) out.push(<Line key={`${m.key}-max`} yAxisId={id} dataKey={`${m.key}_max`} stroke={color} strokeDasharray="4 3" strokeOpacity={0.7} dot={{ r: 2 }} isAnimationActive={false} connectNulls={false}/>, <Line key={`${m.key}-min`} yAxisId={id} dataKey={`${m.key}_min`} stroke={color} strokeDasharray="1 3" strokeOpacity={0.7} dot={{ r: 2 }} isAnimationActive={false} connectNulls={false}/>);
            else out.push(<Area key={`${m.key}-range`} yAxisId={id} dataKey={(r: WeatherPoint) => { const min = r[`${m.key}_min`]; const max = r[`${m.key}_max`]; return typeof min === 'number' && typeof max === 'number' ? [min, max] : null; }} stroke="none" fill={color} fillOpacity={0.14} connectNulls={false} isAnimationActive={false}/>);
          }
          if (showAvg) out.push(bars ? <Bar activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} key={`${m.key}-avg`} yAxisId={id} dataKey={metricColumn(m)} fill={color} fillOpacity={0.85} radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false}/> : <Line key={`${m.key}-avg`} yAxisId={id} dataKey={metricColumn(m)} stroke={color} strokeWidth={1.8} dot={false} connectNulls={false} isAnimationActive={false}/>);
          if (view.inst && hasInst(m)) out.push(<Line key={`${m.key}-inst`} yAxisId={id} dataKey={`${m.key}_inst`} stroke={color} strokeDasharray="3 3" strokeOpacity={0.7} dot={false} connectNulls={false} isAnimationActive={false}/>);
          return out;
        })}
      </ComposedChart>
    </ResponsiveContainer>
  </Card>;
}
