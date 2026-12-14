import { axisInterval, hourTicks } from '@/lib/date-format';
import { fmtEnergy } from '@/lib/energy-format';
import { Button } from '@/components/ui/button';
import { DatePeriodSelector, periodRange, type DateGranularity } from '@/components/DatePeriodSelector';
import { useMemo, useState } from 'react';
import { useSuspenseQuery, queryOptions } from '@tanstack/react-query';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { INVERTERS } from '@/data/simulatedData';
import { StatusBadge, Page, Card, SectionHeader } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { Icon } from '@/components/icons';
import { InvertersPeriodView } from './PeriodViews';
import { InverterInsights } from './InverterInsights';
import { getInverterDay, getInverterMetadata, INVERTER_IDS, type InverterReading } from '@/lib/inverter.functions';

const INV_COLORS: Record<string, string> = { INV01: 'var(--gen)', INV02: 'var(--data)', INV03: 'var(--irr)', INV04: 'var(--purple)' };
const def = (id: string) => INVERTERS.find(i => i.id === id);
const nominal = (id: string) => def(id)?.nominalKw ?? 1;
const hhmm = (iso: string) => new Date(new Date(iso).getTime() - 3 * 3600000).toISOString().slice(11, 16);
const fmt = (v: number | null | undefined, d = 1) => (v == null ? '—' : v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }));

export const inverterMetadataOptions = queryOptions({ queryKey: ['inverters', 'meta'], queryFn: () => getInverterMetadata() });
export const inverterDayOptions = (date: string) => queryOptions({ queryKey: ['inverters', 'day', date], queryFn: () => getInverterDay({ data: { date } }) });

function stats(rows: InverterReading[]) {
  const valid = rows.filter(r => r.active_power_kw != null);
  const p = valid.map(r => r.active_power_kw as number);
  const t = rows.map(r => r.internal_temp).filter((v): v is number => v != null);
  const peakRow = valid.reduce<InverterReading | undefined>((b, r) => (!b || (r.active_power_kw ?? 0) > (b.active_power_kw ?? 0) ? r : b), undefined);
  const last = valid.at(-1);
  return {
    peak: p.length ? Math.max(...p) : null, peakAt: peakRow ? hhmm(peakRow.reading_at) : '—',
    energy: p.reduce((a, v) => a + v, 0) * (15 / 60), tMax: t.length ? Math.max(...t) : null, last, count: rows.length,
  };
}

export default function Inverters() {
  const { data: meta } = useSuspenseQuery(inverterMetadataOptions);
  const [granularity, setGranularity] = useState<DateGranularity>('day');
  const [date, setDate] = useState(meta.defaultDate ?? '2026-10-21');
  const { data } = useSuspenseQuery(inverterDayOptions(date));
  const [selected, setSelected] = useState<string | null>(null);

  const byInv = useMemo(() => Object.fromEntries(INVERTER_IDS.map(id => [id, data.readings.filter(r => r.inverter_id === id)])), [data]);
  const st = useMemo(() => Object.fromEntries(INVERTER_IDS.map(id => [id, stats(byInv[id] ?? [])])), [byInv]);
  const dayEnergy = (id: string, day = date) => data.daily.find(d => d.inverter_id === id && d.day === day)?.energy_kwh ?? null;
  const energyOf = (id: string) => dayEnergy(id) ?? (st[id]!.count ? st[id]!.energy : null);
  const statusOf = (id: string): 'normal' | 'warning' => {
    const s = st[id]!;
    return s.peak == null || s.peak / nominal(id) < 0.6 ? 'warning' : 'normal';
  };

  const chart = useMemo(() => {
    const map = new Map<string, Record<string, number | string | null>>();
    for (const r of data.readings) {
      const k = hhmm(r.reading_at);
      const row = map.get(k) ?? { time: k };
      row[r.inverter_id] = r.active_power_kw == null ? null : r.active_power_kw / nominal(r.inverter_id);
      map.set(k, row);
    }
    return [...map.values()].sort((a, b) => String(a['time']).localeCompare(String(b['time'])));
  }, [data]);

  const week = useMemo(() => {
    const days = [...new Set(data.daily.filter(d => d.inverter_id !== 'USINA').map(d => d.day))].filter(d => d === date).sort();
    return days.map(day => ({ day: day.slice(8, 10) + '/' + day.slice(5, 7), ...Object.fromEntries(INVERTER_IDS.map(id => [id, dayEnergy(id, day)])) }));
  }, [data, date]);

  const sel = selected ? byInv[selected] ?? [] : null;
  const selStats = selected ? st[selected] : null;
  const invDef = selected ? def(selected) : null;
  const selPhase = sel?.map(r => ({ time: hhmm(r.reading_at), A: r.current_a, B: r.current_b, C: r.current_c, T: r.internal_temp })) ?? [];
  const noData = data.readings.length === 0;

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <DatePeriodSelector granularity={granularity} date={date} onGranularityChange={setGranularity} onDateChange={setDate} />
    </div>
  );
  if (granularity !== 'day') { const r = periodRange(granularity, date); return <InvertersPeriodView start={r.start} end={r.end} header={header} />; }

  return (
    <Page>
      {header}

      {noData && <Card className="p-5 text-[13px] text-muted-foreground">Não há leituras dos inversores para este dia.</Card>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {INVERTER_IDS.map(id => {
          const s = st[id]!;
          const pac = s.last?.active_power_kw ?? null;
          return (
            <Button variant="ghost" key={id} onClick={() => setSelected(v => (v === id ? null : id))}
              aria-label={`Detalhes de ${id}`} aria-expanded={selected === id}
              className={`block h-auto min-h-[224px] w-full whitespace-normal text-left bg-card border rounded-lg p-4 transition-all hover:border-input ${selected === id ? 'border-data' : 'border-border'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-display font-semibold text-[15px] text-foreground">{id}</span>
                <StatusBadge status={statusOf(id)} />
              </div>
              <div className="font-mono text-[22px] font-medium" style={{ color: INV_COLORS[id] }}>
                {fmt(s.peak, 1)}<span className="text-sm font-normal text-muted-foreground ml-1">kW pico</span>
              </div>
              <div className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                <Row l="Nominal" v={`${nominal(id)} kW`} />
                <Row l="Normalizado (pico)" v={s.peak == null ? '—' : `${fmt((s.peak / nominal(id)) * 100)}%`} />
                <Row l="Energia do dia" v={fmtEnergy(energyOf(id))} />
                <Row l="Última leitura" v={s.last ? `${hhmm(s.last.reading_at)} · ${fmt(pac, 2)} kW` : '—'} />
              </div>
              <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between text-[10px] text-muted-foreground">
                <span>{selected === id ? 'Ocultar detalhes' : 'Ver medições e detalhes'}</span>
                <Icon name="chevron" className={`w-3.5 h-3.5 text-data transition-transform ${selected === id ? 'rotate-180' : ''}`} />
              </div>
            </Button>
          );
        })}
      </div>

      {selected && sel && selStats && (
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="font-display font-semibold text-[15px] text-foreground">{selected} — Detalhes</span>
              <span className="ml-3 text-[12px] text-muted-foreground">{invDef?.model} · {selStats.last?.serial ?? invDef?.serial}</span>
            </div>
            <Button variant="ghost" onClick={() => setSelected(null)} className="text-muted-foreground hover:text-foreground text-[12px]">fechar ×</Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {[
              { l: 'Potência ativa', v: `${fmt(selStats.last?.active_power_kw, 2)} kW` },
              { l: 'Pico do dia', v: `${fmt(selStats.peak, 2)} kW às ${selStats.peakAt}` },
              { l: 'Corrente fase A', v: `${fmt(selStats.last?.current_a)} A` },
              { l: 'Corrente fase B', v: `${fmt(selStats.last?.current_b)} A` },
              { l: 'Corrente fase C', v: `${fmt(selStats.last?.current_c)} A` },
              { l: 'Temperatura interna', v: `${fmt(selStats.last?.internal_temp, 0)} °C` },
              { l: 'Temp. interna máx.', v: `${fmt(selStats.tMax, 0)} °C` },
              { l: 'Energia do dia', v: fmtEnergy(energyOf(selected)) },
              { l: 'Yield', v: `${fmt(energyOf(selected) == null ? null : energyOf(selected)! / nominal(selected), 2)} kWh/kW` },
              { l: 'Nominal', v: `${nominal(selected)} kW` },
              { l: 'Leituras no dia', v: String(selStats.count) },
              { l: 'Última leitura', v: selStats.last ? hhmm(selStats.last.reading_at) : '—' },
            ].map(item => (
              <div key={item.l} className="bg-secondary rounded-lg px-3 py-2.5">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{item.l}</div>
                <div className="font-mono text-[13px] text-foreground mt-0.5">{item.v}</div>
              </div>
            ))}
          </div>
          <div className="grid lg:grid-cols-2 gap-4 mt-5">
            <div>
              <div className="text-[11px] text-muted-foreground mb-2">Correntes por fase</div>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={selPhase}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} ticks={hourTicks(selPhase)} interval={0} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} unit=" A" width={50} />
                  <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [typeof v === "number" ? v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : v, n]} />} />
                  <Line isAnimationActive={false} dataKey="A" name="Fase A" stroke="var(--gen)" dot={false} />
                  <Line isAnimationActive={false} dataKey="B" name="Fase B" stroke="var(--data)" dot={false} />
                  <Line isAnimationActive={false} dataKey="C" name="Fase C" stroke="var(--irr)" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div>
              <div className="text-[11px] text-muted-foreground mb-2">Temperatura interna</div>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={selPhase}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} ticks={hourTicks(selPhase)} interval={0} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} unit=" °C" width={50} />
                  <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [typeof v === "number" ? v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : v, n]} />} />
                  <Line isAnimationActive={false} dataKey="T" name="Temperatura interna" stroke="var(--purple)" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>
      )}

      <div className={`grid grid-cols-1 gap-3 ${week.length > 0 ? 'lg:grid-cols-2' : ''}`}>
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <SectionHeader>Potência normalizada — {date.split('-').reverse().join('/')}</SectionHeader>
            <span className="text-[11px] text-muted-foreground">Potência AC ÷ Potência nominal</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chart} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} ticks={hourTicks(chart)} interval={0} />
              <YAxis domain={[0, 1]} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
              <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [`${(v * 100).toFixed(1)}%`, n]} />} />
              {INVERTER_IDS.map(id => <Line key={id} isAnimationActive={false} type="monotone" dataKey={id} name={id} stroke={INV_COLORS[id]} strokeWidth={1.5} dot={false} />)}
            </LineChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-2 text-[11px] text-muted-foreground">
            {INVERTER_IDS.map(id => (
              <span key={id} className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 inline-block" style={{ backgroundColor: INV_COLORS[id] }} />{id}
              </span>
            ))}
          </div>
        </Card>

        {week.length > 0 && (
          <Card className="p-5">
            <SectionHeader>Geração diária por inversor (kWh)</SectionHeader>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={week}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" interval={axisInterval(week.length)} tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} width={45} />
                <Tooltip cursor={false} content={<ChartTooltip formatter={(v: number, n: string) => [fmtEnergy(v), n]} />} />
                {INVERTER_IDS.map(id => <Bar activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} key={id} dataKey={id} stackId="e" fill={INV_COLORS[id]} isAnimationActive={false} />)}
              </BarChart>
            </ResponsiveContainer>
          </Card>
        )}
      </div>

      {!noData && <InverterInsights readings={data.readings} date={date} colors={INV_COLORS} />}
    </Page>
  );
}

function Row({ l, v }: { l: string; v: string }) {
  return <div className="flex justify-between gap-2"><span>{l}</span><span className="font-mono text-foreground">{v}</span></div>;
}
