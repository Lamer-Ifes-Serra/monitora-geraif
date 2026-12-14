import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icons';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { Card, SectionHeader, StatusBadge } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { fmtEnergy } from '@/lib/energy-format';
import { INVERTERS } from '@/data/simulatedData';
import { getInverterOps, INVERTER_IDS, type InverterPeriodRow } from '@/lib/inverter.functions';

const COLORS: Record<string, string> = { INV01: 'var(--gen)', INV02: 'var(--data)', INV03: 'var(--irr)', INV04: 'var(--purple)' };
const nominal = (id: string) => INVERTERS.find(i => i.id === id)?.nominalKw ?? 1;
const fmt = (v: number | null | undefined, d = 1) => (v == null ? '—' : v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }));
const ddmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const BANDS = ['< 45 °C', '45–55 °C', '55–60 °C', '> 60 °C'];
const BAND_COLORS = ['var(--data)', 'var(--gen)', 'var(--irr)', 'var(--alert)'];

type ByDay = ({ day: string } & Record<string, number | null>)[];

/** Cartões interativos por inversor nos períodos longos, no mesmo formato da visão Dia. */
export function InverterPeriodCards({ rows, start, end, byDay }: { rows: InverterPeriodRow[]; start: string; end: string; byDay: ByDay }) {
  const ops = useOps(start, end);
  const [selected, setSelected] = useState<string | null>(null);
  const opsOf = (id: string) => ops.data?.filter(d => d.inverterId === id) ?? [];
  const avail = (id: string) => { const o = opsOf(id); const sun = o.reduce((a, d) => a + d.sunBlocks, 0), on = o.reduce((a, d) => a + d.onBlocks, 0); return sun ? on / sun * 100 : null; };
  const sel = rows.find(r => r.inverterId === selected) ?? null;
  const days = byDay.map(d => d.day).sort();
  const selDaily = sel ? days.map(day => ({ day: ddmm(day), E: byDay.find(d => d.day === day)?.[sel.inverterId] ?? null, T: opsOf(sel.inverterId).find(o => o.day === day)?.tempMax ?? null })) : [];
  const genDays = sel ? selDaily.filter(d => (d.E ?? 0) > 0).length : 0;
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {rows.map(r => {
          const id = r.inverterId, nom = nominal(id), av = avail(id);
          const warn = r.peak == null || r.peak / nom < 0.6 || (av != null && av < 90);
          return (
            <Button variant="ghost" key={id} onClick={() => setSelected(v => (v === id ? null : id))}
              aria-label={`Detalhes de ${id}`} aria-expanded={selected === id}
              className={`block h-auto min-h-[224px] w-full whitespace-normal text-left bg-card border rounded-lg p-4 transition-all hover:border-input ${selected === id ? 'border-data' : 'border-border'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-display font-semibold text-[15px] text-foreground">{id}</span>
                <StatusBadge status={warn ? 'warning' : 'normal'} />
              </div>
              <div className="font-mono text-[22px] font-medium" style={{ color: COLORS[id] }}>
                {fmt(r.peak, 1)}<span className="text-sm font-normal text-muted-foreground ml-1">kW pico</span>
              </div>
              <div className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                <Row l="Nominal" v={`${nom} kW`} />
                <Row l="Normalizado (pico)" v={r.peak == null ? '—' : `${fmt(r.peak / nom * 100)}%`} />
                <Row l="Energia do período" v={fmtEnergy(r.energy)} />
                <Row l="Rendimento" v={r.energy == null ? '—' : `${fmt(r.energy / nom, 2)} kWh/kW`} />
              </div>
              <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between text-[10px] text-muted-foreground">
                <span>{selected === id ? 'Ocultar detalhes' : 'Ver medições e detalhes'}</span>
                <Icon name="chevron" className={`w-3.5 h-3.5 text-data transition-transform ${selected === id ? 'rotate-180' : ''}`} />
              </div>
            </Button>
          );
        })}
      </div>

      {sel && (
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="font-display font-semibold text-[15px] text-foreground">{sel.inverterId} — Detalhes</span>
              <span className="ml-3 text-[12px] text-muted-foreground">{INVERTERS.find(i => i.id === sel.inverterId)?.model}</span>
            </div>
            <Button variant="ghost" onClick={() => setSelected(null)} className="text-muted-foreground hover:text-foreground text-[12px]">fechar ×</Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {[
              { l: 'Energia do período', v: fmtEnergy(sel.energy) },
              { l: 'Rendimento', v: sel.energy == null ? '—' : `${fmt(sel.energy / nominal(sel.inverterId), 2)} kWh/kW` },
              { l: 'Fator de capacidade', v: sel.energy == null || !sel.days ? '—' : `${fmt(sel.energy / (nominal(sel.inverterId) * 24 * sel.days) * 100)}%` },
              { l: 'Disponibilidade', v: avail(sel.inverterId) == null ? '—' : `${fmt(avail(sel.inverterId))}%` },
              { l: 'Pico 15 min', v: `${fmt(sel.peak, 2)} kW` },
              { l: 'Temp. interna máx.', v: `${fmt(sel.tempMax, 0)} °C` },
              { l: 'Temp. interna média', v: `${fmt(sel.tempAvg, 0)} °C` },
              { l: 'Média diária', v: sel.energy == null || !sel.days ? '—' : fmtEnergy(sel.energy / sel.days) },
              { l: 'Dias com geração', v: String(genDays) },
              { l: 'Nominal', v: `${nominal(sel.inverterId)} kW` },
            ].map(item => (
              <div key={item.l} className="bg-secondary rounded-lg px-3 py-2.5">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{item.l}</div>
                <div className="font-mono text-[13px] text-foreground mt-0.5">{item.v}</div>
              </div>
            ))}
          </div>
          <div className="grid lg:grid-cols-2 gap-4 mt-5">
            <div>
              <div className="text-[11px] text-muted-foreground mb-2">Geração diária (kWh)</div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={selDaily}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} minTickGap={20} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} width={45} />
                  <Tooltip cursor={false} content={<ChartTooltip formatter={(v: number) => [fmtEnergy(v), 'Energia']} />} />
                  <Bar dataKey="E" name="Energia" fill={COLORS[sel.inverterId]} maxBarSize={36} radius={[2, 2, 0, 0]} isAnimationActive={false} activeBar={{ fillOpacity: 1, stroke: 'var(--foreground)', strokeWidth: 1.5 }} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div>
              <div className="text-[11px] text-muted-foreground mb-2">Temperatura interna máxima diária</div>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={selDaily}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} minTickGap={20} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} unit=" °C" width={50} domain={['auto', 'auto']} />
                  <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [`${fmt(v, 1)} °C`, n]} />} />
                  <Line isAnimationActive={false} dataKey="T" name="Temperatura máx." stroke="var(--purple)" dot={false} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>
      )}
    </>
  );
}

const useOps = (start: string, end: string) =>
  useQuery({ queryKey: ['inverters', 'ops', start, end], queryFn: () => getInverterOps({ data: { start, end } }) });

/** Horas em operação, mapa de calor diário e acompanhamento térmico para Semana/Mês/Ano/Todos. */
export function InverterPeriodInsights({ start, end, byDay }: { start: string; end: string; byDay: ByDay }) {
  const ops = useOps(start, end);
  const data = ops.data ?? [];
  if (ops.isLoading) return <Card className="p-5 text-[13px] text-muted-foreground">Consultando operação dos inversores…</Card>;
  if (!data.length) return null;

  const days = [...new Set(data.map(d => d.day))].sort();
  const sunHours = days.reduce((a, day) => a + (data.find(d => d.day === day)?.sunBlocks ?? 0), 0) / 4;
  const uptime = INVERTER_IDS.map(id => {
    const o = data.filter(d => d.inverterId === id);
    const sun = o.reduce((a, d) => a + d.sunBlocks, 0), on = o.reduce((a, d) => a + d.onBlocks, 0);
    return { id, hours: on / 4, pct: sun ? on / sun * 100 : null };
  });

  const yieldOf = (id: string, day: string) => { const e = byDay.find(d => d.day === day)?.[id]; return e == null ? null : e / nominal(id); };
  const maxY = Math.max(0.01, ...days.flatMap(day => INVERTER_IDS.map(id => yieldOf(id, day) ?? 0)));

  const temp = days.map(day => ({ day: ddmm(day), ...Object.fromEntries(INVERTER_IDS.map(id => [id, data.find(d => d.day === day && d.inverterId === id)?.tempMax ?? null])) }));
  const bands = INVERTER_IDS.map(id => {
    const b = data.filter(d => d.inverterId === id).reduce((a, d) => a.map((v, i) => v + d.bands[i]!), [0, 0, 0, 0]);
    const tot = b.reduce((a, v) => a + v, 0);
    return { id, pct: b.map(v => (tot ? v / tot * 100 : 0)) };
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
      <Card className="p-5">
        <SectionHeader>Horas em operação</SectionHeader>
        <div className="text-[11px] text-muted-foreground mb-3">Sol útil no período: <span className="font-mono text-foreground">{fmt(sunHours)} h</span> (irradiância &gt; 50 W/m²)</div>
        <div className="space-y-3">
          {uptime.map(u => (
            <div key={u.id}>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-mono" style={{ color: COLORS[u.id] }}>{u.id}</span>
                <span className="font-mono text-foreground">{fmt(u.hours)} h · {fmt(u.pct)}%</span>
              </div>
              <div className="h-2 rounded-full bg-secondary overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, u.pct ?? 0)}%`, backgroundColor: COLORS[u.id] }} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <SectionHeader>Mapa de calor diário</SectionHeader>
        <div className="text-[11px] text-muted-foreground mb-3">Rendimento diário (kWh/kW) de cada inversor</div>
        <div className="space-y-1.5">
          {INVERTER_IDS.map(id => (
            <div key={id} className="flex items-center gap-2">
              <span className="w-10 shrink-0 font-mono text-[10px]" style={{ color: COLORS[id] }}>{id}</span>
              <div className="flex flex-1 gap-px">
                {days.map(day => {
                  const y = yieldOf(id, day);
                  return <div key={day} title={`${ddmm(day)} · ${y == null ? 'sem dado' : `${fmt(y, 2)} kWh/kW`}`}
                    className="h-6 flex-1 min-w-px rounded-[2px] bg-secondary">
                    <div className="h-full w-full rounded-[2px]" style={{ backgroundColor: COLORS[id], opacity: y == null ? 0 : 0.12 + 0.88 * (y / maxY) }} />
                  </div>;
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2 pl-12 text-[10px] text-muted-foreground font-mono">
          <span>{ddmm(days[0]!)}</span><span>{ddmm(days.at(-1)!)}</span>
        </div>
      </Card>

      <Card className="p-5">
        <SectionHeader>Temperatura dos inversores</SectionHeader>
        <div className="text-[11px] text-muted-foreground mb-2">Máxima diária (°C)</div>
        <ResponsiveContainer width="100%" height={120}>
          <LineChart data={temp} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} minTickGap={20} />
            <YAxis tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} width={30} domain={['auto', 'auto']} />
            <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [`${fmt(v, 1)} °C`, n]} />} />
            {INVERTER_IDS.map(id => <Line key={id} isAnimationActive={false} dataKey={id} name={id} stroke={COLORS[id]} strokeWidth={1.5} dot={false} connectNulls />)}
          </LineChart>
        </ResponsiveContainer>
        <div className="text-[11px] text-muted-foreground mt-3 mb-1.5">Tempo gerando por faixa térmica</div>
        <div className="space-y-1.5">
          {bands.map(b => (
            <div key={b.id} className="flex items-center gap-2">
              <span className="w-10 shrink-0 font-mono text-[10px]" style={{ color: COLORS[b.id] }}>{b.id}</span>
              <div className="flex h-2.5 flex-1 overflow-hidden rounded-full bg-secondary">
                {b.pct.map((p, i) => <div key={i} title={`${BANDS[i]}: ${fmt(p)}%`} style={{ width: `${p}%`, backgroundColor: BAND_COLORS[i] }} />)}
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-[10px] text-muted-foreground">
          {BANDS.map((l, i) => <span key={l} className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: BAND_COLORS[i] }} />{l}</span>)}
        </div>
      </Card>
    </div>
  );
}

function Row({ l, v }: { l: string; v: string }) {
  return <div className="flex justify-between gap-2"><span>{l}</span><span className="font-mono text-foreground">{v}</span></div>;
}
