import { useMemo, useState } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ZAxis } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { Card, SectionHeader, InfoTip } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { usePlantRealDay, INV_NOMINAL } from '@/lib/plant-real';
import { INVERTER_IDS, type InverterReading } from '@/lib/inverter.functions';

const hhmm = (iso: string) => new Date(new Date(iso).getTime() - 3 * 3600000).toISOString().slice(11, 16);
const fmtH = (h: number) => `${Math.floor(h)}h${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

export function InverterInsights({ readings, date, colors }: { readings: InverterReading[]; date: string; colors: Record<string, string> }) {
  const real = usePlantRealDay(date, true);
  const [inv, setInv] = useState<string>('INV01');

  const scatter = useMemo(() => readings.filter(r => r.inverter_id === inv && r.internal_temp != null && r.active_power_kw != null && r.active_power_kw > 0)
    .map(r => ({ temp: r.internal_temp, pot: r.active_power_kw, time: hhmm(r.reading_at) })), [readings, inv]);

  const heat = useMemo(() => {
    const slots = [...new Set(readings.map(r => hhmm(r.reading_at)))].filter(t => t >= '05:00' && t < '19:00').sort();
    const val = new Map(readings.map(r => [`${r.inverter_id}|${hhmm(r.reading_at)}`, r.active_power_kw == null ? null : r.active_power_kw / INV_NOMINAL[r.inverter_id]!]));
    return { slots, val };
  }, [readings]);

  const uptime = useMemo(() => {
    const sun = new Set((real?.weather ?? []).filter(w => (w.ghi ?? w.ghi2 ?? 0) > 50).map(w => w.time));
    const sunH = sun.size / 4;
    return { sunH, rows: INVERTER_IDS.map(id => {
      const on = readings.filter(r => r.inverter_id === id && sun.has(hhmm(r.reading_at)) && (r.active_power_kw ?? 0) > 0).length / 4;
      return { id, on, pct: sunH > 0 ? Math.min(1, on / sunH) : null };
    }) };
  }, [readings, real]);

  const hourVal = (id: string, h: number) => {
    const vs = heat.slots.filter(t => Number(t.slice(0, 2)) === h).map(t => heat.val.get(`${id}|${t}`)).filter((v): v is number => v != null);
    return vs.length ? vs.reduce((a, v) => a + v, 0) / vs.length : null;
  };
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3 gap-2">
          <SectionHeader className="flex-1">Temperatura × potência</SectionHeader>
          <InfoTip text="Cada ponto é um bloco de 15 min com geração. Se a potência cai enquanto a temperatura interna sobe, o inversor pode estar reduzindo a saída por aquecimento (derating)." />
        </div>
        <div className="flex gap-1 mb-2">
          {INVERTER_IDS.map(id => (
            <button key={id} onClick={() => setInv(id)} className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${inv === id ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>{id}</button>
          ))}
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <ScatterChart margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis type="number" dataKey="temp" name="Temperatura" unit=" °C" domain={['dataMin - 2', 'dataMax + 2']} tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} tickFormatter={v => Math.round(v).toString()} />
            <YAxis type="number" dataKey="pot" name="Potência" unit=" kW" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} width={50} />
            <ZAxis range={[28, 28]} />
            <Tooltip cursor={false} content={<ChartTooltip formatter={(v: number, n: string) => [v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }), n]} colorFor={() => colors[inv]} />} />
            <Scatter data={scatter} fill={colors[inv]} fillOpacity={0.75} isAnimationActive={false} />
          </ScatterChart>
        </ResponsiveContainer>
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-3 gap-2">
          <SectionHeader className="flex-1">Mapa de calor da geração</SectionHeader>
          <InfoTip text="Potência de cada inversor em relação à sua potência nominal, a cada 15 min. Faixas apagadas no meio do dia indicam paradas, sombra ou falhas." />
        </div>
        <div className="space-y-1.5">
          {INVERTER_IDS.map(id => {
            const hours = Array.from({ length: 14 }, (_, i) => i + 5);
            const maxH = Math.max(0.01, ...INVERTER_IDS.flatMap(j => hours.map(h => hourVal(j, h) ?? 0)));
            return (
              <div key={id} className="flex items-center gap-2">
                <span className="w-10 shrink-0 text-[10px] font-mono" style={{ color: colors[id] }}>{id}</span>
                <div className="flex flex-1 gap-px">
                  {hours.map(h => { const v = hourVal(id, h); return (
                    <div key={h} title={`${id} · ${String(h).padStart(2, '0')}h · ${v == null ? 'sem dado' : `${(v * 100).toFixed(0)}% do nominal`}`}
                      className="h-6 flex-1 rounded-[2px] bg-secondary">
                      <div className="h-full w-full rounded-[2px]" style={{ backgroundColor: colors[id], opacity: v == null ? 0 : 0.12 + 0.88 * Math.min(1, v / maxH) }} />
                    </div>
                  ); })}
                </div>
              </div>
            );
          })}
          <div className="flex justify-between pl-12 text-[10px] text-muted-foreground font-mono">
            <span>05h</span><span>12h</span><span>19h</span>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-3 gap-2">
          <SectionHeader className="flex-1">Horas em operação</SectionHeader>
          <InfoTip text="Tempo em que o inversor gerou energia enquanto havia sol útil (irradiância acima de 50 W/m² na estação). 100% significa que não houve parada durante o período de sol." />
        </div>
        <div className="text-[11px] text-muted-foreground mb-3">Sol útil no dia: <span className="font-mono text-foreground">{uptime.sunH ? fmtH(uptime.sunH) : '—'}</span></div>
        <div className="space-y-3">
          {uptime.rows.map(r => (
            <div key={r.id}>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-mono text-muted-foreground">{r.id}</span>
                <span className="font-mono text-foreground">{fmtH(r.on)} · {r.pct == null ? '—' : `${(r.pct * 100).toFixed(0)}%`}</span>
              </div>
              <div className="h-1.5 rounded bg-secondary overflow-hidden">
                <div className="h-full rounded" style={{ width: `${(r.pct ?? 0) * 100}%`, backgroundColor: colors[r.id] }} />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
