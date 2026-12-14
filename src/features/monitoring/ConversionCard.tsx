import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { Card, SectionHeader } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { fmtEnergy } from '@/lib/energy-format';
import { hourTicks } from '@/lib/date-format';
import { getPlantRealDay, getInverterPeriod, type INVERTER_IDS } from '@/lib/inverter.functions';

type Inv = typeof INVERTER_IDS[number];
const pct = (v: number | null) => (v == null ? '—' : `${v.toFixed(1).replace('.', ',')}%`);

function Summary({ dc, ac }: { dc: number; ac: number }) {
  const eff = dc > 0.01 ? (ac / dc) * 100 : null;
  return (
    <div className="grid grid-cols-3 gap-2 mb-4 text-center">
      <div className="rounded-md bg-muted/40 p-2"><div className="text-[10px] text-muted-foreground">Energia DC</div><div className="font-mono text-sm text-data">{fmtEnergy(dc)}</div></div>
      <div className="rounded-md bg-muted/40 p-2"><div className="text-[10px] text-muted-foreground">Energia AC</div><div className="font-mono text-sm text-gen">{fmtEnergy(ac)}</div></div>
      <div className="rounded-md bg-muted/40 p-2"><div className="text-[10px] text-muted-foreground">Eficiência · perdas</div><div className="font-mono text-sm text-foreground">{pct(eff)} · {fmtEnergy(Math.max(0, dc - ac))}</div></div>
    </div>
  );
}

/** Dia: curvas de potência DC (soma dos MPPTs) e AC do inversor, em blocos de 15 min. */
export function ConversionDayCard({ date, inverterId }: { date: string; inverterId: Inv }) {
  const q = useQuery({ queryKey: ['plant-real-day', date], queryFn: () => getPlantRealDay({ data: { date } }) });
  const data = (q.data?.series ?? []).map(p => ({ time: p.time, DC: p.inv[inverterId]?.pdc ?? null, AC: p.inv[inverterId]?.pac ?? null }));
  const dc = data.reduce((a, p) => a + (p.DC ?? 0) * 0.25, 0);
  const ac = data.reduce((a, p) => a + (p.AC ?? 0) * 0.25, 0);
  return (
    <Card className="p-5">
      <SectionHeader>Conversão DC → AC — {inverterId}</SectionHeader>
      <div className="text-[11px] text-muted-foreground mb-3">Potência das strings (DC) comparada à potência entregue à rede (AC).</div>
      {q.isLoading ? <div className="text-[12px] text-muted-foreground">Consultando…</div> : <>
        <Summary dc={dc} ac={ac} />
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="time" ticks={hourTicks(data)} tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} unit=" kW" width={60} />
            <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [`${v.toFixed(2)} kW`, n]} />} />
            <Area isAnimationActive={false} type="monotone" dataKey="DC" stroke="var(--data)" fill="var(--data)" fillOpacity={0.15} strokeWidth={1.6} />
            <Area isAnimationActive={false} type="monotone" dataKey="AC" stroke="var(--gen)" fill="var(--gen)" fillOpacity={0.15} strokeWidth={1.6} />
          </AreaChart>
        </ResponsiveContainer>
      </>}
    </Card>
  );
}

/** Períodos longos: energia DC acumulada (MPPTs) vs energia AC entregue. */
export function ConversionPeriodCard({ start, end, inverterId, dcEnergy }: { start: string; end: string; inverterId: Inv; dcEnergy: number }) {
  const q = useQuery({ queryKey: ['inverters', 'period', start, end], queryFn: () => getInverterPeriod({ data: { start, end } }) });
  const ac = q.data?.rows.find(r => r.inverterId === inverterId)?.energy ?? 0;
  const eff = dcEnergy > 0.01 ? Math.min(100, (ac / dcEnergy) * 100) : 0;
  return (
    <Card className="p-5">
      <SectionHeader>Conversão DC → AC — {inverterId}</SectionHeader>
      <div className="text-[11px] text-muted-foreground mb-3">Energia das strings (DC) comparada à energia entregue à rede (AC) no período.</div>
      {q.isLoading ? <div className="text-[12px] text-muted-foreground">Consultando…</div> : <>
        <Summary dc={dcEnergy} ac={ac} />
        <div className="space-y-3 text-[11px]">
          {[{ n: 'DC', v: dcEnergy, c: 'bg-data' }, { n: 'AC', v: ac, c: 'bg-gen' }].map(r => (
            <div key={r.n} className="flex items-center gap-2">
              <span className="w-8 font-mono text-muted-foreground">{r.n}</span>
              <div className="flex-1 h-3 rounded-full bg-muted overflow-hidden"><div className={`h-full rounded-full ${r.c}`} style={{ width: `${dcEnergy > 0 ? (r.v / Math.max(dcEnergy, ac)) * 100 : 0}%` }} /></div>
              <span className="w-20 text-right font-mono text-foreground">{fmtEnergy(r.v)}</span>
            </div>
          ))}
          <div className="text-[10px] text-muted-foreground">Eficiência média de conversão: {pct(eff || null)}. Perdas incluem inversor e cabeamento.</div>
        </div>
      </>}
    </Card>
  );
}
