import { energyParts, fmtEnergy } from '@/lib/energy-format';
import { weekLabel } from '@/components/DatePeriodSelector';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { useMemo, useState } from 'react';
import { PeriodPicker } from '@/components/PeriodPicker';
import { dayMetrics, getPeriodData, type Period } from '@/lib/period-data';
import { useRealDaily } from '@/lib/plant-real';
import { MetricCard, Page, Card, SectionHeader, InfoTip } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { axisDate, axisInterval } from '@/lib/date-format';
import { revenue } from '@/lib/financial';
import { comparisonConsistency } from '@/lib/comparison-consistency';

const brl = (v: number) => `${v < 0 ? '−' : v > 0 ? '+' : ''}R$ ${Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const P_DC_KWP = 119;

/** Cartão com o valor da referência preso logo abaixo, menor e destacado. */
function WithRef({ value, label = "Referência", children }: { value: string; label?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      {children}
      <div className="mx-3 -mt-px flex items-baseline justify-between gap-2 rounded-b-lg bg-data/15 px-3 py-1.5">
        <span className="text-[10px] font-semibold uppercase text-muted-foreground">{label}</span>
        <span className="font-mono text-[12px] text-data">{value}</span>
      </div>
    </div>
  );
}

export default function EnergyEfficiency() {
  const [period, setPeriod] = useState<Period>('mes');
  const [date, setDate] = useState('2026-10-21');
  const [reference, setReference] = useState('2025-10-01');
  const [refPeriod, setRefPeriod] = useState<Period>('mes');
  const changePeriod = (p: Period) => { setPeriod(p); setRefPeriod(p); };
  const changeRefPeriod = (p: Period) => { setRefPeriod(p); if (p === 'todos') setPeriod('ano'); else setPeriod(p); };
  const real = useRealDaily();
  const current = useMemo(() => getPeriodData(period, date, real), [period, date, real]);
  const baseline = useMemo(() => getPeriodData(refPeriod, reference, real), [refPeriod, reference, real]);
  const fmtAvail = (v: number) => Number.isFinite(v) ? `${v.toFixed(1)}%` : '—';
  const isAll = refPeriod === 'todos';
  // Referência "Todos": o ano analisado é comparado com cada um dos demais anos.
  const analyzedYear = date.slice(0, 4);
  const otherYears = baseline.rows.filter(r => r.month !== analyzedYear && r.energy > 0);
  const othersAvg = otherYears.length ? otherYears.reduce((s, r) => s + r.energy, 0) / otherYears.length : 0;
  const consistency = useMemo(() => comparisonConsistency(
    current.dates.map(d => ({ date: d, energy: dayMetrics(d, real).energy })),
    baseline.dates.filter(d => !isAll || !d.startsWith(analyzedYear)).map(d => ({ date: d, energy: dayMetrics(d, real).energy })),
    period === 'ano' || isAll,
  ), [current.dates, baseline.dates, real, isAll, analyzedYear, period]);
  const consistencyGroups = [
    { key: 'surplus', label: 'Superávit', range: '> +5%', color: 'text-gen', fill: 'bg-gen' },
    { key: 'inline', label: 'Em linha', range: '±5%', color: 'text-data', fill: 'bg-data' },
    { key: 'deficit', label: 'Déficit', range: '< −5%', color: 'text-alert', fill: 'bg-alert' },
  ] as const;
  const COMPARISON_DATA = isAll
    ? otherYears.map(r => ({ month: r.month, energy: current.energy, pr: current.pr, availability: current.availability, refMonth: r.month, refPr: (r as { pr?: number }).pr ?? NaN, refAvail: (r as { availability?: number }).availability ?? NaN, atual: current.energy, baseline: r.energy, variacao: ((current.energy - r.energy) / r.energy * 100).toFixed(1) }))
    : current.rows.map((row, i) => {
      const b = baseline.rows[i];
      const base = b?.energy;
      return { ...row, refMonth: b?.month ?? null, refPr: b?.pr ?? NaN, refAvail: b?.availability ?? NaN, atual: row.energy, baseline: base ?? null, variacao: base ? ((row.energy - base) / base * 100).toFixed(1) : null };
    });
  const totalAtual = current.energy;
  const totalBaseline = isAll ? othersAvg : baseline.energy;
   const variacaoTotal = (totalBaseline ? (totalAtual - totalBaseline) / totalBaseline * 100 : 0).toFixed(1);
   const refLabel = isAll ? 'média dos demais anos' : period === 'ano' ? reference.slice(0, 4) : period === 'semana' ? weekLabel(reference) : period === 'mes' ? reference.slice(0, 7) : reference.split('-').reverse().join('/');
   const currentLabel = period === 'ano' ? date.slice(0,4) : period === 'semana' ? weekLabel(date) : period === 'mes' ? date.slice(0,7) : date.split('-').reverse().join('/');
  const decomp = (() => {
          const dE = totalAtual - totalBaseline;
          const lnE = totalAtual > 0 && totalBaseline > 0 ? Math.log(totalAtual / totalBaseline) : NaN;
          const lr = (a: number, r: number) => (Number.isFinite(a) && Number.isFinite(r) && a > 0 && r > 0 ? Math.log(a / r) : 0);
          const hasAv = Number.isFinite(current.availability) && Number.isFinite(baseline.availability);
          const lYr = lr(current.yr, baseline.yr);
          const lAv = hasAv ? lr(current.availability, baseline.availability) : 0;
          const lPr = lr(current.pr, baseline.pr) - lAv;
          const share = (l: number) => (Number.isFinite(lnE) && lnE !== 0 ? dE * l / lnE : 0);
          const items = [
            { l: 'Clima (irradiação)', v: share(lYr), d: 'Mais ou menos sol que na referência' },
            { l: 'Disponibilidade', v: share(lAv), d: hasAv ? 'Tempo parado durante o sol' : 'Sem dados de disponibilidade' },
            { l: 'Eficiência (PR)', v: share(lPr), d: 'Perdas de conversão, sujidade, temperatura' },
          ];
          const rest = Number.isFinite(lnE) ? dE - items.reduce((t, x) => t + x.v, 0) : 0;
          if (Math.abs(rest) > Math.abs(dE) * 0.01) items.push({ l: 'Outros', v: rest, d: 'Diferenças de dados e período' });
    return { dE, items };
  })();
  return (
    <Page>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4 [&_[role=group]>span]:text-xs [&_[role=group]>span]:font-semibold [&_[role=group]>span]:text-white">
        <PeriodPicker period={period} date={date} onPeriod={changePeriod} onDate={setDate} label="Período analisado" hideAll />
        <PeriodPicker period={refPeriod} date={reference} onPeriod={changeRefPeriod} onDate={setReference} label="Período de referência" />
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 items-start gap-3">
        <WithRef value={fmtEnergy(totalBaseline)} label="Linha de base"><MetricCard label="Geração Atual" value={energyParts(totalAtual).value} unit={energyParts(totalAtual).unit} color="green" /></WithRef>
        <WithRef value={`${baseline.yf.toFixed(2)} kWh/kWp`}><MetricCard label="Energia Específica" value={current.yf.toFixed(2)} unit="kWh/kWp" color="cyan" /></WithRef>
        <WithRef value={`${(baseline.pr * 100).toFixed(1)}%`}><MetricCard label="PR Médio" value={(current.pr * 100).toFixed(1)} unit="%" color="cyan" /></WithRef>
        <WithRef value={fmtAvail(baseline.availability)}><MetricCard label="Disponib. Média" value={fmtAvail(current.availability).replace('%', '')} unit={Number.isFinite(current.availability) ? '%' : ''} color="cyan" tooltip="Disponibilidade operacional (IEC 61724): tempo em que os inversores geraram potência (PAC > 0) dividido pelo tempo com sol útil (GHI > 50 W/m²). Noites não contam; desligamentos, falhas ou manutenção durante o sol reduzem o valor." /></WithRef>
        <MetricCard label="Diferença de Energia" value={energyParts(totalAtual - totalBaseline).value} unit={energyParts(totalAtual - totalBaseline).unit} color="dim" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
      {/* Comparison chart */}
      <Card className="p-5 lg:col-span-2">
        <SectionHeader>Período analisado versus Período de referência</SectionHeader>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={COMPARISON_DATA} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="month" tickFormatter={axisDate} interval={axisInterval(COMPARISON_DATA.length)} tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false}
              tickFormatter={v => `${(v / 1000).toFixed(0)}k`} unit=" kWh" />
            <Tooltip cursor={false} content={<ChartTooltip
              formatter={(v: number, name: string) => [
                fmtEnergy(v),
                name === 'atual' ? (isAll ? `Geração ${analyzedYear}` : 'Geração Atual') : (isAll ? 'Ano de referência' : `Referência ${refLabel}`)
              ]}
            />} />
            <Legend formatter={name => name === 'atual' ? (isAll ? `Geração ${analyzedYear}` : 'Geração Atual') : (isAll ? 'Ano de referência' : `Referência ${refLabel}`)} wrapperStyle={{ fontSize: 12 }} />
            <Bar activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} isAnimationActive={false} dataKey="baseline" fill="var(--muted-foreground)" fillOpacity={0.45} radius={[2, 2, 0, 0]} name="baseline" />
            <Bar activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} isAnimationActive={false} dataKey="atual" fill="var(--gen)" fillOpacity={0.85} radius={[2, 2, 0, 0]} name="atual" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card className="p-5">
        <SectionHeader>Decomposição da Diferença</SectionHeader>
        {(() => {
          const { dE, items } = decomp;
          const max = Math.max(1, ...items.map(x => Math.abs(x.v)));
          return (
            <>
              <div className="mb-4 flex items-baseline justify-between">
                <span className="text-[12px] text-muted-foreground">Diferença total</span>
                <span className={`font-mono text-lg ${dE >= 0 ? 'text-gen' : 'text-crit'}`}>{dE >= 0 ? '+' : '−'}{fmtEnergy(Math.abs(dE))}</span>
              </div>
              <div className="space-y-3">
                {items.map(x => (
                  <div key={x.l}>
                    <div className="flex items-baseline justify-between text-[12px]">
                      <span className="text-foreground">{x.l}</span>
                      <span className={`font-mono ${x.v >= 0 ? 'text-gen' : 'text-crit'}`}>{x.v >= 0 ? '+' : '−'}{fmtEnergy(Math.abs(x.v))}</span>
                    </div>
                    <div className="relative mt-1 h-2 rounded-full bg-secondary">
                      <div className="absolute inset-y-0 left-1/2 w-px bg-muted-foreground/40" />
                      <div className="absolute inset-y-0 rounded-full" style={{ width: `${Math.abs(x.v) / max * 50}%`, [x.v >= 0 ? 'left' : 'right']: '50%', backgroundColor: x.v >= 0 ? 'var(--gen)' : 'var(--crit)' }} />
                    </div>
                    <div className="mt-0.5 text-[10px] text-muted-foreground">{x.d}</div>
                  </div>
                ))}
              </div>
            </>
          );
        })()}
      </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
      <div className="flex h-full flex-col gap-3">
      <section className={`keep-border border-l-2 pl-5 py-2 ${Number(variacaoTotal) >= 0 ? 'border-gen' : 'border-alert'}`}>
        <SectionHeader>Leitura de Resultados</SectionHeader>
        <p className="text-sm leading-6 text-foreground">{isAll ? <>{analyzedYear} ficou <strong className={Number(variacaoTotal) >= 0 ? 'text-gen' : 'text-alert'}>{Math.abs(Number(variacaoTotal)).toLocaleString('pt-BR')}% {Number(variacaoTotal) >= 0 ? 'acima' : 'abaixo'}</strong> da média dos demais anos.</> : <>{currentLabel}: <strong className={Number(variacaoTotal) >= 0 ? 'text-gen' : 'text-alert'}>{Math.abs(Number(variacaoTotal)).toLocaleString('pt-BR')}% {Number(variacaoTotal) >= 0 ? 'acima' : 'abaixo'}</strong> da referência {refLabel}.</>}</p>
        <p className="mt-1 text-xs text-muted-foreground">Confira irradiação e disponibilidade antes de concluir a causa.</p>
      </section>

      <Card className="p-5 flex-1">
        <div className="flex items-start justify-between gap-2">
          <SectionHeader>Consistência da Comparação</SectionHeader>
          <InfoTip text="Balanço de Dias: variação da geração diária frente à referência. Superávit acima de +5%, em linha de −5% a +5% e déficit abaixo de −5%. Dia, Semana e Mês comparam a mesma posição no período; Ano compara o mesmo dia do calendário; Todos usa a média desse dia nos demais anos. Referências ausentes ou iguais a zero são excluídas. A comparação não isola o efeito do clima." />
        </div>
        <div className="grid grid-cols-3 gap-3">
          {consistencyGroups.map(item => {
            const group = consistency.groups[item.key];
            const mean = group.count ? group.sumPercent / group.count : null;
            return <div key={item.key} className="min-w-0">
              <div className={`text-[11px] font-semibold ${item.color}`}>{item.label}</div>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-1 font-mono">
                <span className={`text-2xl ${item.color}`}>{group.count}</span>
                <span className="text-[10px] text-muted-foreground">{group.count === 1 ? 'dia' : 'dias'}</span>
              </div>
              <div className="text-[10px] text-muted-foreground">{item.range}</div>
              <div className={`mt-1 text-[11px] font-mono ${item.color}`}>{mean === null ? '—' : `${mean > 0 ? '+' : ''}${mean.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`} <span className="font-sans text-muted-foreground">média</span></div>
            </div>;
          })}
        </div>
        <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-secondary" role="img" aria-label={consistencyGroups.map(item => `${item.label}: ${consistency.groups[item.key].count} dias`).join(', ')}>
          {consistencyGroups.map(item => <div key={item.key} className={item.fill} style={{ flex: consistency.groups[item.key].count }} />)}
        </div>
        <div className="mt-2 flex flex-wrap justify-between gap-1 text-[10px] text-muted-foreground">
          <span>{consistency.total} {consistency.total === 1 ? 'dia comparável' : 'dias comparáveis'}</span>
          {consistency.excluded > 0 && <span>{consistency.excluded} sem referência válida</span>}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-foreground/85">
          {!consistency.total ? 'Sem dias comparáveis nos períodos selecionados.' : consistency.concentratedDays > 0
            ? `${consistency.lossConcentration.toFixed(0)}% das perdas diárias concentram-se ${consistency.concentratedDays === 1 ? 'no dia de maior queda' : `nos ${consistency.concentratedDays} dias de maior queda`}.`
            : 'Nenhum dia comparável gerou abaixo da referência.'}
        </p>
      </Card>
      </div>

      {/* M&V section */}
      <Card className="flex h-full flex-col p-5">
        <SectionHeader>Medição e Verificação (M&V)</SectionHeader>
        <div className="grid flex-1 grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex min-h-0 flex-col">
            <div className="text-[12px] text-muted-foreground mb-3">Parâmetros do período de referência</div>
            <div className="flex flex-1 flex-col justify-between">
              {[
                { l: 'Período de Referência', v: refLabel },
                { l: 'Metodologia', v: 'IEA PVPS Task 13 / ISO 50006' },
                { l: 'Variável Independente', v: 'Irradiância Global Horizontal (GHI)' },
                { l: 'Resolução Temporal', v: isAll ? 'Anual' : period === 'ano' ? 'Mensal' : 'Diária' },
                { l: 'Limite de Variação', v: '±5%' },
              ].map(item => (
                <div key={item.l} className="flex justify-between gap-4 py-1.5 border-b border-border text-[12px]">
                  <span className="text-muted-foreground">{item.l}</span>
                  <span className="ml-auto text-right font-mono text-foreground/85">{item.v}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex min-h-0 flex-col">
            <div className="text-[12px] text-muted-foreground mb-3">Variação mensal (Atual vs. Baseline)</div>
            <div className="flex flex-1 flex-col justify-between">
              {COMPARISON_DATA.slice(-6).map(row => {
                const vari = Number(row.variacao ?? 0);
                return (
                  <div key={row.month} className="flex items-center gap-3 text-[12px]">
                    <span className="font-mono text-muted-foreground w-20 shrink-0 whitespace-nowrap">{row.month}</span>
                    <div className="flex-1 min-w-0 bg-secondary rounded-full h-1.5">
                      <div
                        className="h-1.5 rounded-full"
                        style={{
                          width: `${Math.min(100, Math.abs(vari))}%`,
                          backgroundColor: vari >= 0 ? 'var(--gen)' : 'var(--crit)',
                        }}
                      />
                    </div>
                    <span className={`font-mono w-16 shrink-0 whitespace-nowrap text-right ${vari >= 0 ? 'text-gen' : 'text-crit'}`}>
                      {vari >= 0 ? '+' : ''}{row.variacao ?? "—"}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Card className="p-5">
          <SectionHeader>Impacto Financeiro</SectionHeader>
          <div className="flex items-baseline justify-between">
            <span className="text-[12px] text-muted-foreground">Receita versus referência</span>
            <span className={`font-mono text-lg ${decomp.dE >= 0 ? 'text-gen' : 'text-crit'}`}>{brl(revenue(decomp.dE))}</span>
          </div>
          <div className="mt-3 space-y-1.5">
            {decomp.items.map(x => (
              <div key={x.l} className="flex justify-between text-[12px]">
                <span className="text-muted-foreground">{x.l}</span>
                <span className={`font-mono ${x.v >= 0 ? 'text-gen' : 'text-crit'}`}>{brl(revenue(x.v))}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between text-[11px] text-muted-foreground"><span>Receita do período: <span className="font-mono text-foreground">{brl(revenue(totalAtual)).replace('+', '')}</span></span><span>Referência: <span className="font-mono text-data">{brl(revenue(totalBaseline)).replace('+', '')}</span></span></div>
        </Card>
        <Card className="p-5">
          {(() => {
            const conv = (e: number, yr: number) => (Number.isFinite(yr) && yr > 0 ? e / P_DC_KWP / yr : NaN);
            const cA = conv(totalAtual, current.yr);
            const cR = conv(totalBaseline, baseline.yr);
            const d = Number.isFinite(cA) && Number.isFinite(cR) && cR > 0 ? (cA / cR - 1) * 100 : NaN;
            const max = Math.max(cA || 0, cR || 0, 1);
            const f2 = (v: number) => (Number.isFinite(v) ? v.toFixed(2) : '—');
            const rows = [
              { l: 'Período analisado', c: cA, yf: totalAtual / P_DC_KWP, yr: current.yr, color: 'var(--gen)', cls: 'text-foreground' },
              { l: 'Referência', c: cR, yf: totalBaseline / P_DC_KWP, yr: baseline.yr, color: 'var(--data)', cls: 'text-data' },
            ];
            return (
              <>
                <div className="flex items-start justify-between gap-2"><SectionHeader>Eficácia de Conversão (Yf/Yr)</SectionHeader><InfoTip text="Energia específica (Yf, kWh/kWp) dividida pelas horas de sol pleno (Yr, kWh/m² ÷ 1 kW/m²). Mostra quanto a usina converteu de cada unidade de sol recebida, sem o efeito de o período ter sido mais ou menos ensolarado." /></div>
                <div className="flex items-baseline justify-between">
                  <span className="text-[12px] text-muted-foreground">Variação de conversão</span>
                  <span className={`font-mono text-lg ${!Number.isFinite(d) ? '' : d >= 0 ? 'text-gen' : 'text-crit'}`}>{Number.isFinite(d) ? `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}%` : '—'}</span>
                </div>
                <div className="mt-3 space-y-2.5 text-[12px]">
                  {rows.map(r => (
                    <div key={r.l}>
                      <div className="flex justify-between"><span className="text-muted-foreground">{r.l}</span><span className={`font-mono ${r.cls}`}>{f2(r.c)} <span className="text-[10px] text-muted-foreground">kWh/kWp por HSP</span></span></div>
                      <div className="mt-1 h-2 rounded-full bg-secondary"><div className="h-2 rounded-full" style={{ width: `${Number.isFinite(r.c) ? r.c / max * 100 : 0}%`, backgroundColor: r.color }} /></div>
                      <div className="mt-0.5 flex justify-between text-[10px] text-muted-foreground"><span>Yf {f2(r.yf)} kWh/kWp</span><span>Yr {f2(r.yr)} HSP</span></div>
                    </div>
                  ))}
                </div>
              </>
            );
          })()}
        </Card>
      </div>
      {/* Monthly detail table */}
      <Card>
        <div className="px-5 pt-4 pb-2 border-b border-border">
          <SectionHeader>Detalhamento do Período</SectionHeader>
        </div>
        <div className="period-table-scroll" role="region" aria-label="Detalhamento do Período" tabIndex={0}>
          <table className="w-full text-[12px]">
            <thead>
              <tr className="border-b border-border">
                {['Data', 'Data ref.', 'Geração Atual (kWh)', `Referência ${refLabel} (kWh)`, 'Variação', 'PR Atual', 'PR Ref.', 'Disponib. Atual', 'Disponib. Ref.'].map(h => (
                  <th key={h} className="px-4 py-2 text-left text-[11px] text-muted-foreground font-medium uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARISON_DATA.map((row, i) => {
                const vari = Number(row.variacao ?? 0);
                return (
                  <tr key={row.month} className="border-b border-border hover:bg-secondary">
                    <td className="px-4 py-2.5 font-mono text-foreground/85">{row.month}</td>
                    <td className="px-4 py-2.5 font-mono text-muted-foreground">{row.refMonth ?? "—"}</td>
                    <td className="px-4 py-2.5 font-mono text-gen">{row.atual.toLocaleString('pt-BR')}</td>
                    <td className="px-4 py-2.5 font-mono text-muted-foreground">{row.baseline?.toLocaleString('pt-BR') ?? "—"}</td>
                    <td className="px-4 py-2.5 font-mono">
                      <span className={vari >= 0 ? 'text-gen' : 'text-crit'}>
                        {vari >= 0 ? '+' : ''}{row.variacao ?? "—"}%
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-data">{(row.pr * 100).toFixed(1)}%</td>
                    <td className="px-4 py-2.5 font-mono text-muted-foreground">{Number.isFinite(row.refPr) ? `${(row.refPr * 100).toFixed(1)}%` : "—"}</td>
                    <td className="px-4 py-2.5 font-mono text-foreground/85">{fmtAvail(row.availability)}</td>
                    <td className="px-4 py-2.5 font-mono text-muted-foreground">{fmtAvail(row.refAvail)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </Page>
  );
}
