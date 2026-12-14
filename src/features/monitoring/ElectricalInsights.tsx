import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, Cell, ReferenceLine } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { Card, SectionHeader, InfoTip } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { hourTicks } from '@/lib/date-format';

export type ElecRow = { time: string; pac: number | null; pdc: number | null; idc: number | null; iac: number | null; q: number | null; vdc: number | null; ghi?: number | null };
type Peak = { id: string; energy: number; kwp: number; yield: number };

const fmt = (v: number, d = 1) => v.toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: d });
const axis = { fontSize: 10, fill: 'var(--muted-foreground)' };

function Head({ title, info }: { title: string; info: string }) {
  return <div className="flex items-start justify-between gap-2"><SectionHeader>{title}</SectionHeader><InfoTip text={info} /></div>;
}
function Empty({ text }: { text: string }) {
  return <div className="flex h-[170px] items-center justify-center text-center text-[12px] text-muted-foreground px-4">{text}</div>;
}
function Stat({ label, value, tone = 'text-foreground' }: { label: string; value: string; tone?: string }) {
  return <div><div className="text-[10px] uppercase text-muted-foreground">{label}</div><div className={`font-mono text-[15px] ${tone}`}>{value}</div></div>;
}
const NO_DAY = 'Sem medição';
const NO_AC = 'Sem medição';

/* ---------- DC ---------- */
export function VoltCurrentCard({ rows }: { rows: ElecRow[] | null }) {
  const ok = rows?.some(r => r.vdc != null && r.idc != null);
  return (
    <Card className="min-w-0 p-5">
      <Head title="Tensão × Corrente DC" info="Tensão e corrente DC ao longo do dia. Com o sol, a corrente sobe e a tensão fica estável: sinal de que o inversor segue o ponto de máxima potência." />
      {!ok ? <Empty text={NO_DAY} /> : (
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={rows!} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="time" tick={axis} tickLine={false} axisLine={false} ticks={hourTicks(rows as unknown as Record<string, unknown>[])} interval={0} />
            <YAxis yAxisId="v" tick={axis} tickLine={false} axisLine={false} unit=" V" width={52} />
            <YAxis yAxisId="i" orientation="right" tick={axis} tickLine={false} axisLine={false} unit=" A" width={44} />
            <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [typeof v === 'number' ? fmt(v) : v, n]} />} />
            <Line yAxisId="v" isAnimationActive={false} type="monotone" dataKey="vdc" name="Tensão (V)" stroke="var(--irr)" strokeWidth={1.5} dot={false} connectNulls />
            <Line yAxisId="i" isAnimationActive={false} type="monotone" dataKey="idc" name="Corrente (A)" stroke="var(--data)" strokeWidth={1.5} dot={false} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}

export function VdcRangeCard({ rows }: { rows: ElecRow[] | null }) {
  const vals = (rows ?? []).filter(r => r.vdc != null && (r.pdc ?? 0) > 0.2).map(r => r.vdc!);
  const inR = vals.filter(v => v >= 200 && v <= 850).length;
  const pct = vals.length ? (inR / vals.length) * 100 : null;
  const tone = pct == null ? '' : pct >= 95 ? 'text-gen' : pct >= 80 ? 'text-irr' : 'text-alert';
  return (
    <Card className="min-w-0 p-5">
      <Head title="Tensão DC dentro da faixa" info="Parte do tempo em operação (potência DC acima de 0,2 kW) em que a tensão DC ficou na faixa nominal de 200 a 850 V." />
      {pct == null ? <Empty text={NO_DAY} /> : (
        <div className="space-y-4 pt-2">
          <div className={`font-mono text-[34px] ${tone}`}>{fmt(pct)}%</div>
          <div className="h-2 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-gen" style={{ width: `${pct}%` }} /></div>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Mín." value={`${fmt(Math.min(...vals), 0)} V`} />
            <Stat label="Média" value={`${fmt(vals.reduce((a, b) => a + b, 0) / vals.length, 0)} V`} />
            <Stat label="Máx." value={`${fmt(Math.max(...vals), 0)} V`} />
          </div>
          <div className="text-[11px] text-muted-foreground">{inR * 15 / 60} h de {vals.length * 15 / 60} h em operação</div>
        </div>
      )}
    </Card>
  );
}

export function CurrentIrradianceCard({ rows }: { rows: ElecRow[] | null }) {
  const ok = rows?.some(r => r.idc != null && r.ghi != null);
  return (
    <Card className="min-w-0 p-5">
      <Head title="Corrente DC × irradiância" info="A corrente DC deve acompanhar a irradiância. Se a corrente cai enquanto o sol continua forte, pode haver sujeira, sombra ou falha." />
      {!ok ? <Empty text={NO_DAY} /> : (
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={rows!} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="time" tick={axis} tickLine={false} axisLine={false} ticks={hourTicks(rows as unknown as Record<string, unknown>[])} interval={0} />
            <YAxis yAxisId="i" tick={axis} tickLine={false} axisLine={false} unit=" A" width={44} />
            <YAxis yAxisId="g" orientation="right" tick={axis} tickLine={false} axisLine={false} width={40} />
            <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [typeof v === 'number' ? fmt(v) : v, n]} />} />
            <Line yAxisId="i" isAnimationActive={false} type="monotone" dataKey="idc" name="Corrente (A)" stroke="var(--data)" strokeWidth={1.5} dot={false} connectNulls />
            <Line yAxisId="g" isAnimationActive={false} type="monotone" dataKey="ghi" name="GHI (W/m²)" stroke="var(--irr)" strokeWidth={1.5} dot={false} strokeDasharray="4 2" connectNulls />
          </LineChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}

const INV_COLORS: Record<string, string> = { INV01: 'var(--gen)', INV02: 'var(--data)', INV03: 'var(--irr)', INV04: 'var(--purple)' };
export function DcYieldCard({ peaks, selected = null }: { peaks: Peak[] | null; selected?: string | null }) {
  const has = peaks?.some(p => p.energy > 0);
  const list = peaks ?? [];
  const max = Math.max(...list.map(x => x.yield), 0) || 1;
  const avg = list.length ? list.reduce((s, p) => s + p.yield, 0) / list.length : 0;
  const sel = selected ? list.find(p => p.id === selected) : undefined;
  const dev = sel && avg ? (sel.yield / avg - 1) * 100 : 0;
  const devTone = Math.abs(dev) <= 5 ? 'text-gen' : Math.abs(dev) <= 15 ? 'text-irr' : 'text-alert';
  return (
    <Card className="min-w-0 p-5">
      <Head title="Rendimento DC" info="Energia DC recebida dos módulos dividida pela potência instalada de cada inversor (kWh/kWp). Com um inversor selecionado, ele é destacado e comparado à média dos quatro: desvio pequeno indica funcionamento equilibrado." />
      {!has ? <Empty text={NO_DAY} /> : (
        <div className="space-y-3 pt-2">
          {sel && (
            <div className="grid grid-cols-2 gap-2 pb-1">
              <Stat label={sel.id} value={`${fmt(sel.yield, 2)} kWh/kWp`} />
              <Stat label="Desvio da média" value={`${dev >= 0 ? '+' : ''}${fmt(dev)}%`} tone={devTone} />
            </div>
          )}
          {list.map(p => {
            const dim = sel && p.id !== sel.id;
            return (
              <div key={p.id} style={{ opacity: dim ? 0.4 : 1 }}>
                <div className="flex justify-between text-[12px]"><span style={{ color: INV_COLORS[p.id] }}>{p.id}</span><span className="font-mono">{fmt(p.yield, 2)} kWh/kWp · {fmt(p.energy)} kWh</span></div>
                <div className="relative mt-1 h-1.5 rounded-full bg-secondary overflow-hidden"><div className="h-full" style={{ width: `${(p.yield / max) * 100}%`, background: INV_COLORS[p.id] }} /></div>
              </div>
            );
          })}
          {sel && <div className="text-[11px] text-muted-foreground">Média dos inversores: {fmt(avg, 2)} kWh/kWp</div>}
        </div>
      )}
    </Card>
  );
}

/* ---------- AC ---------- */
export function AcVoltageCard() {
  return (
    <Card className="min-w-0 p-5">
      <Head title="Tensão AC por fase" info="Tensão de cada fase ao longo do dia, com a faixa adequada de 207 a 231 V marcada." />
      <Empty text={NO_AC} />
    </Card>
  );
}
export function FrequencyCard() {
  return (
    <Card className="min-w-0 p-5">
      <Head title="Frequência da rede" info="Curva da frequência da rede e tempo dentro da faixa de 59,5 a 60,5 Hz." />
      <Empty text={NO_AC} />
    </Card>
  );
}
export function PhaseBalanceCard() {
  return (
    <Card className="min-w-0 p-5">
      <Head title="Equilíbrio entre as fases" info="Diferença de tensão e de corrente entre as três fases. Desequilíbrio alto pode indicar problema na conexão ou na rede." />
      <Empty text={NO_AC} />
    </Card>
  );
}

export function LoadingCard({ rows, nominal }: { rows: ElecRow[] | null; nominal: number }) {
  const data = (rows ?? []).filter(r => r.pac != null).map(r => ({ time: r.time, load: (r.pac! / nominal) * 100 }));
  const op = data.filter(d => d.load > 0.5);
  const high = op.filter(d => d.load > 90).length;
  const peak = op.length ? Math.max(...op.map(d => d.load)) : 0;
  return (
    <Card className="min-w-0 p-5">
      <Head title="Carregamento" info={`Potência AC dividida pela potência nominal (${nominal} kW). Muito tempo acima de 90% indica que o inversor pode estar cortando potência.`} />
      {!op.length ? <Empty text={NO_DAY} /> : (
        <>
          <div className="grid grid-cols-2 gap-2 mb-2">
            <Stat label="Pico" value={`${fmt(peak)}%`} tone={peak > 90 ? 'text-alert' : 'text-gen'} />
            <Stat label="Acima de 90%" value={`${fmt(high * 15 / 60, 2)} h`} tone={high ? 'text-alert' : 'text-foreground'} />
          </div>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <XAxis dataKey="time" tick={axis} tickLine={false} axisLine={false} ticks={hourTicks(data as unknown as Record<string, unknown>[])} interval={0} />
              <YAxis tick={axis} tickLine={false} axisLine={false} unit="%" width={40} domain={[0, 100]} />
              <ReferenceLine y={90} stroke="var(--alert)" strokeDasharray="4 3" />
              <Tooltip cursor={{ fill: 'var(--secondary)' }} content={<ChartTooltip formatter={(v: number) => [`${fmt(v)}%`, 'Carregamento']} />} />
              <Bar dataKey="load" isAnimationActive={false} radius={[2, 2, 0, 0]}>
                {data.map(d => <Cell key={d.time} fill={d.load > 90 ? 'var(--alert)' : 'var(--gen)'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </>
      )}
    </Card>
  );
}
