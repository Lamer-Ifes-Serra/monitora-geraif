import { hourTicks } from '@/lib/date-format';
import { Button } from '@/components/ui/button';
import { DatePeriodSelector, periodRange, type DateGranularity } from '@/components/DatePeriodSelector';
import { useMemo, useState } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { INVERTERS } from '@/data/simulatedData';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { getInverterDcDay, INVERTER_IDS, type InverterDcReading } from '@/lib/inverter.functions';
import { StatusBadge, Page, Card, SectionHeader } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { StringsPeriodView } from './PeriodViews';
import { MpptVoltageDayCard } from './MpptVoltageCard';

const STATUS_COLORS: Record<string, string> = {
  normal: 'var(--gen)',
  anomaly: 'var(--alert)',
  nodata: 'var(--border)',
  nogen: 'var(--irr)',
};

const STATUS_BG: Record<string, string> = {
  normal: 'bg-gen/10 border-gen/30',
  anomaly: 'bg-alert/10 border-alert/30',
  nodata: 'bg-card border-border',
  nogen: 'bg-irr/10 border-irr/30',
};

export const inverterDcOptions = (date: string, inverterId: typeof INVERTER_IDS[number]) =>
  queryOptions({ queryKey: ['inverters', 'dc', date, inverterId], queryFn: () => getInverterDcDay({ data: { date, inverterId } }) });

const hhmm = (iso: string) => new Date(new Date(iso).getTime() - 3 * 3600000).toISOString().slice(11, 16);
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };

type StringView = { id: string; status: 'normal' | 'anomaly' | 'nodata' | 'nogen'; power: number | null; voltage: number | null; current: number | null; ratio: number | null };
type MpptView = { id: string; power: number; voltage: number | null; current: number; strings: StringView[] };

function buildView(rows: InverterDcReading[]) {
  const times = [...new Set(rows.map(r => r.reading_at))].sort();
  const mpptRows = rows.filter(r => r.channel_type === 'mppt');
  const channels = [...new Set(mpptRows.map(r => r.channel))].sort((a, b) => a - b);
  // instante de maior potência DC total do inversor
  const totals = new Map<string, number>();
  for (const r of mpptRows) totals.set(r.reading_at, (totals.get(r.reading_at) ?? 0) + (r.power_kw ?? 0));
  let peakAt = times[0] ?? '';
  for (const [t, v] of totals) if (v > (totals.get(peakAt) ?? -1)) peakAt = t;
  const at = (type: string, ch: number) => rows.find(r => r.reading_at === peakAt && r.channel_type === type && r.channel === ch);
  const strRows = rows.filter(r => r.channel_type === 'string');
  const maxPow = (ch: number) => Math.max(0, ...strRows.filter(r => r.channel === ch).map(r => r.power_kw ?? 0));
  const mppts: MpptView[] = channels.map(ch => {
    const m = at('mppt', ch);
    const strs = [1, 2, 3].map(k => (ch - 1) * 3 + k);
    const peer = strs.map(s => at('string', s)?.current_a ?? 0).filter(v => v > 0.5);
    const med = median(peer);
    const strings: StringView[] = strRows.length ? strs.map(s => {
      const r = at('string', s);
      if (maxPow(s) <= 0.01) return { id: `PV${s}`, status: 'nodata', power: null, voltage: null, current: null, ratio: null };
      const cur = r?.current_a ?? 0;
      const ratio = med > 0 ? cur / med : null;
      const status = cur < 0.1 ? 'nogen' : ratio != null && ratio < 0.75 ? 'anomaly' : 'normal';
      return { id: `PV${s}`, status, power: r?.power_kw ?? 0, voltage: r?.voltage_v ?? null, current: cur, ratio };
    }) : [];
    return { id: `MPPT${ch}`, power: m?.power_kw ?? 0, voltage: m?.voltage_v ?? null, current: m?.current_a ?? 0, strings };
  });
  const history = times.map(t => ({
    time: hhmm(t),
    ...Object.fromEntries(mpptRows.filter(r => r.reading_at === t).map(r => [`MPPT${r.channel}`, r.power_kw ?? 0])),
  }));
  return { mppts, history, peakTime: peakAt ? hhmm(peakAt) : null };
}

export default function StringsPV() {
  const [selectedInv, setSelectedInv] = useState<typeof INVERTER_IDS[number]>('INV01');
  const [selectedMppt, setSelectedMppt] = useState<string | null>(null);
  const [granularity, setGranularity] = useState<DateGranularity>('day');
  const [date, setDate] = useState('2026-10-21');
  const { data: rows = [], isFetching } = useQuery({ ...inverterDcOptions(date, selectedInv), enabled: granularity === 'day' });
  const range = periodRange(granularity, date);
  const view = useMemo(() => buildView(rows), [rows]);
  const mppts = view.mppts;
  const mpptChartData = mppts.map(m => ({ name: m.id, power: m.power }));
  const historyData = view.history;

  return (
    <Page>
      {/* Inverter selector */}
      <div className="flex flex-wrap items-end gap-2">
        {INVERTERS.map(inv => (
          <Button variant="ghost"
            key={inv.id}
            onClick={() => { setSelectedInv(inv.id as typeof INVERTER_IDS[number]); setSelectedMppt(null); }}
            className={`px-4 py-2 rounded-lg text-[13px] font-medium transition-colors border ${
              selectedInv === inv.id
                ? 'bg-secondary text-foreground border-data'
                : 'bg-card text-muted-foreground border-border hover:text-foreground'
            }`}
          >
            {inv.id} <span className="text-[11px] opacity-70 ml-1">{inv.nominalKw} kW</span>
          </Button>
        ))}
        <div className="ml-auto">
          <DatePeriodSelector granularity={granularity} date={date} onGranularityChange={setGranularity} onDateChange={setDate} />
        </div>
      </div>

      {granularity !== 'day' ? <StringsPeriodView start={range.start} end={range.end} inverterId={selectedInv} /> : <>
      {/* MPPT power chart + history, side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3 gap-3">
          <SectionHeader className="whitespace-nowrap">Potência por MPPT — {selectedInv}</SectionHeader>
          <span className="text-[11px] text-muted-foreground text-right">{isFetching ? 'Consultando…' : rows.length === 0 ? 'Sem medições para esta data' : `Médias de 15 min · pico (${view.peakTime})`}</span>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={mpptChartData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} unit=" kW" />
            <Tooltip cursor={false} content={<ChartTooltip formatter={(v: number) => [`${v.toFixed(2)} kW`, 'Potência']} />} />
            <Bar activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} isAnimationActive={false} dataKey="power" fill="var(--data)" fillOpacity={0.8} radius={[3, 3, 0, 0]}
              onClick={(data: { name: string }) => setSelectedMppt(s => s === data.name ? null : data.name)} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-3 gap-3">
          <SectionHeader className="whitespace-nowrap">Histórico por MPPT — {selectedInv}</SectionHeader>
          <span className="text-[11px] text-muted-foreground text-right shrink-0 whitespace-nowrap">{selectedMppt ? `Destaque: ${selectedMppt}` : 'Todos os MPPTs'}</span>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={historyData}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} ticks={hourTicks(historyData as Record<string, unknown>[])} interval={0} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} unit=" kW" />
            <Tooltip content={<ChartTooltip formatter={(value: number, name: string) => [`${value.toFixed(2)} kW`, name]} />} />
            {mppts.map((mppt, index) => (
              <Line isAnimationActive={false} key={mppt.id} type="monotone" dataKey={mppt.id} stroke={['var(--data)', 'var(--gen)', 'var(--irr)', 'var(--purple)'][index]} strokeWidth={selectedMppt === mppt.id ? 2.5 : 1.4} strokeOpacity={selectedMppt && selectedMppt !== mppt.id ? 0.25 : 1} dot={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </Card>
      </div>

      {/* MPPT cards with strings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {mppts.map(mppt => (
          <Card key={mppt.id} className={`p-4 transition-all cursor-pointer ${selectedMppt === mppt.id ? 'border-data' : ''}`}
            onClick={() => setSelectedMppt(s => s === mppt.id ? null : mppt.id)}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display font-semibold text-[13px] text-foreground">{mppt.id}</span>
                <span className="text-[11px] text-muted-foreground">{selectedInv}</span>
              </div>
              <div className="flex gap-4 text-[11px] font-mono text-foreground">
                <span><span className="text-muted-foreground">P: </span>{mppt.power.toFixed(2)} kW</span>
                <span><span className="text-muted-foreground">V: </span>{mppt.voltage ?? '—'} V</span>
                <span><span className="text-muted-foreground">I: </span>{mppt.current.toFixed(1)} A</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {mppt.strings.map(str => (
                <div key={str.id} className={`rounded-md p-2.5 border text-[11px] ${STATUS_BG[str.status] ?? STATUS_BG['nodata']}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono font-medium text-foreground">{str.id}</span>
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[str.status] }} />
                  </div>
                  {str.power !== null ? (
                    <div className="space-y-0.5 font-mono text-muted-foreground">
                      <div><span className="text-muted-foreground">P</span> {str.power.toFixed(2)} kW</div>
                      <div><span className="text-muted-foreground">V</span> {str.voltage} V</div>
                      <div><span className="text-muted-foreground">I</span> {str.current?.toFixed(2)} A</div>
                    </div>
                  ) : (
                    <div className="text-muted-foreground italic">Sem dados</div>
                  )}
                  <div className="mt-1">
                    <StatusBadge status={str.status === 'anomaly' ? 'anomaly' : str.status === 'nodata' ? 'nodata' : 'normal'} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      {/* String heatmap + mismatch index */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="p-5">
        <SectionHeader>Heatmap de Correntes das Strings — {selectedInv}</SectionHeader>
        <div className="text-[11px] text-muted-foreground mb-3">Corrente relativa à mediana do grupo. Valores menores podem indicar sombreamento, sujidade ou necessidade de investigação.</div>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${mppts.length}, minmax(0, 1fr))` }}>
          {mppts.map(mppt => (
            <div key={mppt.id}>
              <div className="text-[10px] text-muted-foreground mb-1 text-center">{mppt.id}</div>
              {mppt.strings.map(str => {
                const ratio = str.ratio;
                 const tone = ratio == null ? 'bg-muted text-muted-foreground border-border' :
                   ratio > 0.92 ? 'bg-gen/15 text-gen border-gen/40' :
                   ratio >= 0.75 ? 'bg-irr/15 text-irr border-irr/40' :
                   'bg-crit/15 text-crit border-crit/40';
                return (
                  <div key={str.id}
                     className={`border rounded-md p-2 mb-2 text-center font-mono ${tone}`}>
                     <div className="text-foreground mb-1 text-[10px]">{str.id}</div>
                     <span className="text-xs font-semibold">{ratio != null ? `${(ratio * 100).toFixed(0)}%` : '—'}</span>
                  </div>
                );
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
        <div className="mt-2 text-[10px] text-muted-foreground">
          Nota: ausência de geração pode indicar período noturno, sombreamento, ou ausência de dados — não necessariamente defeito.
        </div>
      </Card>

      <MpptVoltageDayCard rows={rows} inverterId={selectedInv} hhmm={hhmm} />
      </div>
      </>}
    </Page>
  );
}
