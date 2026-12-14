import { useQuery } from '@tanstack/react-query';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { Card, SectionHeader } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { hourTicks } from '@/lib/date-format';
import { getMpptVoltageDaily, type INVERTER_IDS } from '@/lib/inverter.functions';

const COLORS = ['var(--data)', 'var(--gen)', 'var(--irr)', 'var(--purple)'];
const AXIS = { fontSize: 10, fill: 'var(--muted-foreground)' };
const v0 = (v: number) => `${Math.round(v).toLocaleString('pt-BR')} V`;

function Summary({ items }: { items: { id: string; mean: number | null; color: string }[] }) {
  return (
    <div className="grid gap-2 mb-4 text-center" style={{ gridTemplateColumns: `repeat(${Math.max(1, items.length)}, minmax(0, 1fr))` }}>
      {items.map(i => (
        <div key={i.id} className="rounded-md bg-muted/40 p-2">
          <div className="text-[10px] text-muted-foreground">{i.id} · média</div>
          <div className="font-mono text-sm" style={{ color: i.color }}>{i.mean == null ? '—' : v0(i.mean)}</div>
        </div>
      ))}
    </div>
  );
}

type DayRow = { reading_at: string; channel_type: string; channel: number; voltage_v: number | null; power_kw: number | null };

/** Dia: curva de tensão DC de cada MPPT em blocos de 15 min. */
export function MpptVoltageDayCard({ rows, inverterId, hhmm }: { rows: DayRow[]; inverterId: string; hhmm: (t: string) => string }) {
  const m = rows.filter(r => r.channel_type === 'mppt');
  const channels = [...new Set(m.map(r => r.channel))].sort((a, b) => a - b);
  const times = [...new Set(m.map(r => r.reading_at))].sort();
  const data = times.map(t => ({ time: hhmm(t), ...Object.fromEntries(m.filter(r => r.reading_at === t).map(r => [`MPPT${r.channel}`, r.voltage_v && r.voltage_v > 0 ? r.voltage_v : null])) }));
  const items = channels.map((c, i) => {
    const vs = m.filter(r => r.channel === c && (r.power_kw ?? 0) > 0.2 && (r.voltage_v ?? 0) > 0).map(r => r.voltage_v as number);
    return { id: `MPPT${c}`, mean: vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null, color: COLORS[i % COLORS.length]! };
  });
  return (
    <Card className="p-5">
      <SectionHeader>Tensão por MPPT — {inverterId}</SectionHeader>
      <div className="text-[11px] text-muted-foreground mb-3">Tensão DC de cada entrada a cada 15 min; média considera apenas horários com geração.</div>
      <Summary items={items} />
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="time" ticks={hourTicks(data)} tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} unit=" V" width={56} />
          <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [v0(v), n]} />} />
          {channels.map((c, i) => <Line key={c} dataKey={`MPPT${c}`} stroke={COLORS[i % COLORS.length]} dot={false} strokeWidth={1.8} connectNulls={false} />)}
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
}

/** Períodos: tensão média diária de cada MPPT. */
export function MpptVoltagePeriodCard({ start, end, inverterId }: { start: string; end: string; inverterId: typeof INVERTER_IDS[number] }) {
  const q = useQuery({ queryKey: ['inverters', 'mppt-voltage', start, end, inverterId], queryFn: () => getMpptVoltageDaily({ data: { start, end, inverterId } }) });
  const days = q.data?.days ?? [];
  const channels = [...new Set(days.flatMap(d => d.mppts.map(m => m.channel)))].sort((a, b) => a - b);
  const data = days.map(d => ({ time: d.day.slice(8, 10) + '/' + d.day.slice(5, 7), ...Object.fromEntries(d.mppts.map(m => [`MPPT${m.channel}`, Math.round(m.mean)])) }));
  const items = channels.map((c, i) => {
    const vs = days.flatMap(d => d.mppts.filter(m => m.channel === c).map(m => m.mean));
    return { id: `MPPT${c}`, mean: vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null, color: COLORS[i % COLORS.length]! };
  });
  return (
    <Card className="p-5">
      <SectionHeader>Tensão por MPPT — {inverterId}</SectionHeader>
      <div className="text-[11px] text-muted-foreground mb-3">Tensão DC média de cada entrada por dia, considerando apenas horários com geração.</div>
      {q.isLoading ? <div className="text-[12px] text-muted-foreground">Consultando…</div>
        : q.data?.limited ? <div className="text-[12px] text-muted-foreground">Selecione Semana ou Mês para ver a tensão diária dos MPPTs.</div>
        : !days.length ? <div className="text-[12px] text-muted-foreground">Sem leituras de tensão no período.</div> : <>
          <Summary items={items} />
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="time" tick={AXIS} tickLine={false} axisLine={false} minTickGap={12} />
              <YAxis tick={AXIS} tickLine={false} axisLine={false} unit=" V" width={56} domain={['auto', 'auto']} />
              <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [v0(v), n]} />} />
              {channels.map((c, i) => <Line key={c} dataKey={`MPPT${c}`} stroke={COLORS[i % COLORS.length]} dot={{ r: 2 }} strokeWidth={1.8} />)}
            </LineChart>
          </ResponsiveContainer>
        </>}
    </Card>
  );
}
