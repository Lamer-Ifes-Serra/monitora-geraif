import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { Card, SectionHeader, InfoTip } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { axisDate, axisInterval } from '@/lib/date-format';
import { getDcElecDaily, type DcElecDay } from '@/lib/inverter.functions';
import { INV_NOMINAL } from '@/lib/plant-real';
import { DcYieldCard } from './ElectricalInsights';

const IDS = ['INV01', 'INV02', 'INV03', 'INV04'];
const fmt = (v: number, d = 1) => v.toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: d });
const axis = { fontSize: 10, fill: 'var(--muted-foreground)' };
const label = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

function Head({ title, info }: { title: string; info: string }) {
  return <div className="flex items-start justify-between gap-2"><SectionHeader>{title}</SectionHeader><InfoTip text={info} /></div>;
}
function Empty({ text }: { text: string }) {
  return <div className="flex h-[170px] items-center justify-center text-center text-[12px] text-muted-foreground px-4">{text}</div>;
}
function Stat({ label: l, value, tone = 'text-foreground' }: { label: string; value: string; tone?: string }) {
  return <div><div className="text-[10px] uppercase text-muted-foreground">{l}</div><div className={`font-mono text-[15px] ${tone}`}>{value}</div></div>;
}

type Day = { day: string; label: string; energy: number; op: number; inR: number; vAvg: number | null; vMin: number | null; vMax: number | null; iAvg: number | null; h: number | null };

/** Combina os inversores escolhidos em uma linha por dia (corrente somada, tensão média ponderada pelo tempo em operação). */
function combine(rows: DcElecDay[], ids: string[]): Day[] {
  const by = new Map<string, DcElecDay[]>();
  for (const r of rows) if (ids.includes(r.inverterId)) (by.get(r.day) ?? by.set(r.day, []).get(r.day)!).push(r);
  return [...by.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, rs]) => {
    const op = rs.reduce((s, r) => s + r.opBlocks, 0);
    const vw = rs.filter(r => r.vAvg != null && r.opBlocks > 0);
    const w = vw.reduce((s, r) => s + r.opBlocks, 0);
    const mins = rs.map(r => r.vMin).filter((v): v is number => v != null), maxs = rs.map(r => r.vMax).filter((v): v is number => v != null);
    const is = rs.map(r => r.iAvg).filter((v): v is number => v != null);
    return { day, label: label(day), energy: rs.reduce((s, r) => s + r.energy, 0), op, inR: rs.reduce((s, r) => s + r.inRange, 0),
      vAvg: w ? vw.reduce((s, r) => s + r.vAvg! * r.opBlocks, 0) / w : null, vMin: mins.length ? Math.min(...mins) : null, vMax: maxs.length ? Math.max(...maxs) : null,
      iAvg: is.length ? is.reduce((a, b) => a + b, 0) : null, h: rs[0]?.hGhi ?? null };
  });
}

export function useDcPeriodCards({ start, end, selected, enabled }: { start: string; end: string; selected: string; enabled: boolean }) {
  const q = useQuery({ queryKey: ['electrical', 'dc-daily', start, end], queryFn: () => getDcElecDaily({ data: { start, end } }), enabled });
  const ids = selected === 'usina' ? IDS : [selected];
  const days = useMemo(() => combine(q.data ?? [], ids), [q.data, selected]); // eslint-disable-line react-hooks/exhaustive-deps
  const peaks = useMemo(() => IDS.map(id => {
    const e = (q.data ?? []).filter(r => r.inverterId === id).reduce((s, r) => s + r.energy, 0);
    const kwp = INV_NOMINAL[id] ?? 35;
    return { id, energy: e, kwp, yield: e / kwp };
  }), [q.data]);
  const loading = q.isLoading ? 'Carregando…' : 'Sem medição';
  const top = useMemo(() => {
    const rs = (q.data ?? []).filter(r => ids.includes(r.inverterId));
    if (!rs.length) return null;
    const w = rs.filter(r => r.vAvg != null && r.opBlocks > 0), wt = w.reduce((s, r) => s + r.opBlocks, 0);
    const vMins = rs.map(r => r.vMin).filter((v): v is number => v != null), vMaxs = rs.map(r => r.vMax).filter((v): v is number => v != null);
    const energy = rs.reduce((s, r) => s + r.energy, 0);
    const kwp = ids.reduce((s, id) => s + (INV_NOMINAL[id] ?? 35), 0);
    const byDay = new Map<string, number>();
    for (const r of rs) if (r.iMax != null) byDay.set(r.day, (byDay.get(r.day) ?? 0) + r.iMax);
    let peak: { v: number; day: string } | null = null;
    for (const [day, v] of byDay) if (!peak || v > peak.v) peak = { v, day };
    const hours = rs.reduce((s, r) => s + r.opBlocks, 0) * 0.25 / ids.length;
    return { vAvg: wt ? w.reduce((s, r) => s + r.vAvg! * r.opBlocks, 0) / wt : null, vMin: vMins.length ? Math.min(...vMins) : null, vMax: vMaxs.length ? Math.max(...vMaxs) : null, energy, yld: energy / kwp, peak, hours };
  }, [q.data, selected, days]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = top;
  const energyTxt = t ? (t.energy >= 1000 ? `${fmt(t.energy / 1000, 2)} MWh` : `${fmt(t.energy, 2)} kWh`) : '—';
  const cards = [
    { l: 'Tensão DC média', v: t?.vAvg != null ? `${Math.round(t.vAvg)} V` : '—', sub: t?.vMin != null && t.vMax != null ? `mín ${Math.round(t.vMin)} V · máx ${Math.round(t.vMax)} V` : '', color: 'text-irr', info: 'Média da tensão DC apenas nos blocos de 15 min com geração (PDC > 0,2 kW), ponderada pelo tempo em operação. Mín. e máx. são os extremos do período.' },
    { l: 'Energia DC total', v: energyTxt, sub: t ? `${fmt(t.yld, 1)} kWh/kWp` : '', color: 'text-gen', info: 'Soma da energia DC no período. O rendimento divide pela potência nominal dos inversores selecionados.' },
    { l: 'Corrente DC máxima', v: t?.peak ? `${fmt(t.peak.v, 1)} A` : '—', sub: t?.peak ? `em ${label(t.peak.day)}` : '', color: 'text-data', info: 'Maior corrente DC registrada no período (soma dos inversores na Usina) e o dia em que ocorreu.' },
    { l: 'Tempo em operação', v: t ? `${fmt(t.hours, 0)} h` : '—', sub: selected === 'usina' ? 'média por inversor' : 'com geração ativa', color: 'text-gen', info: 'Horas em que o inversor gerou (PDC > 0,2 kW). Na Usina, média entre os quatro inversores.' },
  ];
  return {
    top: (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {cards.map(c => (
          <div key={c.l} className="bg-card border border-border rounded-lg px-4 py-3">
            <div className="text-[11px] text-muted-foreground uppercase mb-1 flex items-start justify-between gap-1"><span>{c.l}</span><InfoTip text={c.info} /></div>
            <div className={`break-words font-mono font-medium text-lg ${c.color}`}>{q.isLoading ? '…' : c.v}</div>
            {c.sub && <div className="text-[11px] text-muted-foreground mt-0.5">{c.sub}</div>}
          </div>
        ))}
      </div>
    ),
    side: <VoltCurrentPeriod days={days} empty={loading} />,
    bottom: (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <VdcRangePeriod days={days} empty={loading} />
        <CurrentIrrPeriod days={days} empty={loading} />
        <DcYieldCard peaks={q.data?.length ? peaks : null} selected={selected === 'usina' ? null : selected} />
      </div>
    ),
  };
}

function VoltCurrentPeriod({ days, empty }: { days: Day[]; empty: string }) {
  const ok = days.some(d => d.vAvg != null);
  return (
    <Card className="min-w-0 p-5">
      <Head title="Tensão × Corrente DC" info="Média diária, considerando só o tempo em operação (potência DC acima de 0,2 kW). Tensão estável com a corrente variando conforme o sol indica que o inversor segue o ponto de máxima potência." />
      {!ok ? <Empty text={empty} /> : (
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={days} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} tickFormatter={axisDate} interval={axisInterval(days.length)} />
            <YAxis yAxisId="v" tick={axis} tickLine={false} axisLine={false} unit=" V" width={52} />
            <YAxis yAxisId="i" orientation="right" tick={axis} tickLine={false} axisLine={false} unit=" A" width={44} />
            <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [typeof v === 'number' ? fmt(v) : v, n]} />} />
            <Line yAxisId="v" isAnimationActive={false} type="monotone" dataKey="vAvg" name="Tensão média (V)" stroke="var(--irr)" strokeWidth={1.5} dot={days.length <= 31} connectNulls />
            <Line yAxisId="i" isAnimationActive={false} type="monotone" dataKey="iAvg" name="Corrente média (A)" stroke="var(--data)" strokeWidth={1.5} dot={days.length <= 31} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}

function VdcRangePeriod({ days, empty }: { days: Day[]; empty: string }) {
  const op = days.reduce((s, d) => s + d.op, 0), inR = days.reduce((s, d) => s + d.inR, 0);
  const pct = op ? (inR / op) * 100 : null;
  const tone = pct == null ? '' : pct >= 95 ? 'text-gen' : pct >= 80 ? 'text-irr' : 'text-alert';
  const mins = days.map(d => d.vMin).filter((v): v is number => v != null), maxs = days.map(d => d.vMax).filter((v): v is number => v != null);
  const w = days.filter(d => d.vAvg != null && d.op);
  const avg = w.length ? w.reduce((s, d) => s + d.vAvg! * d.op, 0) / w.reduce((s, d) => s + d.op, 0) : null;
  return (
    <Card className="min-w-0 p-5">
      <Head title="Tensão DC dentro da faixa" info="Parte do tempo em operação do período em que a tensão DC ficou na faixa nominal de 200 a 850 V. Mín. e Máx. são os extremos do período." />
      {pct == null ? <Empty text={empty} /> : (
        <div className="space-y-4 pt-2">
          <div className={`font-mono text-[34px] ${tone}`}>{fmt(pct)}%</div>
          <div className="h-2 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-gen" style={{ width: `${pct}%` }} /></div>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Mín." value={mins.length ? `${fmt(Math.min(...mins), 0)} V` : '—'} />
            <Stat label="Média" value={avg != null ? `${fmt(avg, 0)} V` : '—'} />
            <Stat label="Máx." value={maxs.length ? `${fmt(Math.max(...maxs), 0)} V` : '—'} />
          </div>
          <div className="text-[11px] text-muted-foreground">{fmt(inR * 15 / 60, 0)} h de {fmt(op * 15 / 60, 0)} h em operação · {days.length} dias</div>
        </div>
      )}
    </Card>
  );
}

function CurrentIrrPeriod({ days, empty }: { days: Day[]; empty: string }) {
  const ok = days.some(d => d.iAvg != null && d.h != null);
  return (
    <Card className="min-w-0 p-5">
      <Head title="Corrente DC × irradiância" info="Corrente DC média de cada dia ao lado da irradiação do dia (kWh/m²). As duas devem subir e cair juntas; dias com corrente baixa e sol forte podem indicar sujeira, sombra ou falha." />
      {!ok ? <Empty text={empty} /> : (
        <>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={days} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} tickFormatter={axisDate} interval={axisInterval(days.length)} />
              <YAxis yAxisId="i" tick={axis} tickLine={false} axisLine={false} unit=" A" width={44} />
              <YAxis yAxisId="h" orientation="right" tick={axis} tickLine={false} axisLine={false} width={36} />
              <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [typeof v === 'number' ? fmt(v, 2) : v, n]} />} />
              <ReferenceLine yAxisId="i" y={0} stroke="var(--border)" />
              <Line yAxisId="i" isAnimationActive={false} type="monotone" dataKey="iAvg" name="Corrente média (A)" stroke="var(--data)" strokeWidth={1.5} dot={false} connectNulls />
              <Line yAxisId="h" isAnimationActive={false} type="monotone" dataKey="h" name="Irradiação (kWh/m²)" stroke="var(--irr)" strokeWidth={1.5} dot={false} strokeDasharray="4 2" connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </>
      )}
    </Card>
  );
}
