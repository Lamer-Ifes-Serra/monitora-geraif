import { hourTicks, axisDate, axisInterval } from '@/lib/date-format';
import { fmtEnergy } from '@/lib/energy-format';
import type { DateGranularity } from '@/components/DatePeriodSelector';
import { useMemo } from 'react';
import { ComposedChart, LineChart, BarChart, Bar, Cell, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { PLANT } from '@/data/simulatedData';
import { modelHistorySeries } from '@/data/history';
import { Card, SectionHeader, DataTag, InfoTip } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { usePlantRealDay, realModelSeries, correlation, MODEL_PARAMS } from '@/lib/plant-real';

/** Seção do modelo de geração esperada, controlada pelo seletor de período da página de Metas. */
export function ModelSection({ granularity, date, rows = [] }: { granularity: DateGranularity; date: string; rows?: { label: string; realizado: number; clima: number | null }[] }) {
  const bars = useMemo(() => rows.map(r => ({ label: r.label, measured: r.realizado, modeled: r.clima, residual: r.clima === null ? null : +(r.realizado - r.clima).toFixed(1) })), [rows]);
  const useBars = granularity !== 'day' && bars.length > 0;
  const real = usePlantRealDay(date, granularity === 'day');
  const realSeries = useMemo(() => real ? realModelSeries(real.series, real.weather) : [], [real]);
  const isReal = realSeries.length > 0;
  const modelData = useMemo(() => isReal ? realSeries : modelHistorySeries(granularity, date), [isReal, realSeries, granularity, date]);
  const corr = correlation(modelData.map(d => d.measured), modelData.map(d => d.modeled));

  const mae = +(modelData.reduce((a, d) => a + Math.abs(d.measured - d.modeled), 0) / modelData.length).toFixed(2);
  const rmse = +(Math.sqrt(modelData.reduce((a, d) => a + (d.measured - d.modeled) ** 2, 0) / modelData.length)).toFixed(2);
  const energyMeasured = modelData.reduce((a, d) => a + d.measured * (15 / 60), 0);
  const energyModeled = modelData.reduce((a, d) => a + d.modeled * (15 / 60), 0);
  const energyError = (energyModeled ? ((energyMeasured - energyModeled) / energyModeled) * 100 : 0).toFixed(1);

  const residualData = modelData;

  return (
    <>
      {/* Model parameters */}
      <Card className="p-5">
        <SectionHeader>Parâmetros do Modelo</SectionHeader>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { l: 'Potência DC', v: `${PLANT.dcPower} kWp` },
            { l: 'Potência AC', v: `${PLANT.acPower} kW` },
            { l: 'Inclinação', v: `${PLANT.tilt}°` },
            { l: 'Azimute', v: `${PLANT.azimuth}°`, d: 'Direção para a qual os módulos estão voltados: 0° é norte geográfico, 90° leste, 180° sul. No hemisfério sul, o azimute 0° (norte) maximiza a geração anual.' },
            { l: 'Coef. Temperatura', v: `${PLANT.tempCoeff} /°C`, d: 'Quanto a potência do módulo varia a cada grau Celsius acima de 25 °C. Valor negativo significa perda de potência em dias quentes — típico de −0,35% a −0,45% por °C.' },
            { l: 'Modelo Térmico', v: PLANT.thermalModel, d: 'Equação usada para estimar a temperatura da célula a partir da temperatura ambiente, irradiância e vento. O modelo de Faiman é simples e amplamente validado.' },
            { l: 'Transposição', v: 'Perez', d: 'Método que converte a irradiância medida na horizontal (GHI) para o plano inclinado dos módulos (POA). O modelo de Perez é referência internacional por sua precisão.' },
          ].map(item => (
            <div key={item.l} className="bg-secondary rounded-lg px-3 py-2.5">
              <div className="flex items-center text-[10px] text-muted-foreground uppercase tracking-wider">{item.l}{item.d && <InfoTip text={item.d} />}</div>
              <div className="font-mono text-[13px] text-foreground mt-0.5">{item.v}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Model quality indicators */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-card border border-border rounded-lg px-4 py-3">
          <div className="flex items-center text-[11px] text-muted-foreground uppercase tracking-wider mb-1">MAE<InfoTip text="Erro Médio Absoluto: média das diferenças (em valor absoluto) entre a potência medida e a modelada em cada leitura. Quanto menor, melhor o ajuste do modelo." /></div>
          <div className="font-mono text-xl text-data">{mae} <span className="text-sm text-muted-foreground">kW</span></div>
        </div>
        <div className="bg-card border border-border rounded-lg px-4 py-3">
          <div className="flex items-center text-[11px] text-muted-foreground uppercase tracking-wider mb-1">RMSE<InfoTip text="Raiz do Erro Quadrático Médio: semelhante ao MAE, mas penaliza mais os erros grandes. Útil para detectar horários em que o modelo erra muito, mesmo que a média seja boa." /></div>
          <div className="font-mono text-xl text-data">{rmse} <span className="text-sm text-muted-foreground">kW</span></div>
        </div>
        <div className="bg-card border border-border rounded-lg px-4 py-3">
          <div className="flex items-center text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Correlação<InfoTip text="Coeficiente de correlação entre as curvas medida e modelada, de −1 a 1. Valores próximos de 1 indicam que o modelo acompanha bem o comportamento da usina ao longo do dia." /></div>
          <div className="font-mono text-xl text-data">{Number.isFinite(corr) ? corr.toFixed(3) : '—'}</div>
        </div>
        <div className="bg-card border border-border rounded-lg px-4 py-3">
          <div className="flex items-center text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Erro Energético<InfoTip text="Diferença percentual entre a energia medida e a energia esperada pelo modelo no período. Negativo: a usina gerou menos que o previsto; positivo: gerou mais." /></div>
          <div className={`font-mono text-xl ${parseFloat(energyError) >= 0 ? 'text-gen' : 'text-crit'}`}>
            {parseFloat(energyError) >= 0 ? '+' : ''}{energyError}%
          </div>
        </div>
      </div>

      {useBars ? (
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <SectionHeader>Energia Medida vs. Energia Modelada</SectionHeader>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart syncId="model" data={bars} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tickFormatter={axisDate} tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} interval={axisInterval(bars.length)} />
            <YAxis width={56} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
            <Tooltip cursor={false} content={<ChartTooltip formatter={(v: number, name: string) => [fmtEnergy(v), name === 'measured' ? 'Energia Medida' : 'Energia Modelada']} />} />
            <Bar activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} isAnimationActive={false} dataKey="measured" fill="var(--gen)" radius={[3, 3, 0, 0]} name="measured" />
            <Bar activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} isAnimationActive={false} dataKey="modeled" fill="var(--purple)" radius={[3, 3, 0, 0]} name="modeled" />
          </BarChart>
        </ResponsiveContainer>
        <div className="flex gap-4 mt-2 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm bg-gen inline-block" /><DataTag type="medido" /></span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm bg-purple inline-block" /><DataTag type="modelado" /></span>
        </div>
      </Card>
      <Card className="p-5">
        <SectionHeader>Resíduo do Modelo (Medido − Modelado)</SectionHeader>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart syncId="model" data={bars} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tickFormatter={axisDate} tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} interval={axisInterval(bars.length)} />
            <YAxis width={56} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
            <ReferenceLine y={0} stroke="var(--input)" strokeWidth={1} />
            <Tooltip cursor={false} content={<ChartTooltip formatter={(v: number) => [fmtEnergy(v), 'Resíduo']} />} />
            <Bar activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} isAnimationActive={false} dataKey="residual" radius={[3, 3, 0, 0]} name="residual">
              {bars.map(b => <Cell key={b.label} fill={(b.residual ?? 0) >= 0 ? 'var(--gen)' : 'var(--alert)'} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="mt-2 text-[11px] text-muted-foreground">
          Barras acima de zero: a usina gerou mais que o modelo; abaixo: gerou menos. O modelo usa a irradiação medida de cada dia × 119 kWp × PR 80%.
        </div>
      </Card>
      </div>
      ) : (
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {/* Main comparison chart */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <SectionHeader>Potência Medida vs. Potência Modelada</SectionHeader>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <ComposedChart syncId="model" data={residualData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} ticks={hourTicks(residualData as Record<string, unknown>[])} interval={0} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} unit=" kW" />
            <Tooltip content={<ChartTooltip
              formatter={(v: number, name: string) => [
                `${v.toFixed(2)} kW`,
                name === 'measured' ? 'Potência Medida' : 'Potência Modelada'
              ]}
            />} />
            <Line isAnimationActive={false} type="monotone" dataKey="measured" stroke="var(--gen)" strokeWidth={1.5} dot={false} name="measured" />
            <Line isAnimationActive={false} type="monotone" dataKey="modeled" stroke="var(--purple)" strokeWidth={1.5} dot={false} strokeDasharray="5 3" name="modeled" />
          </ComposedChart>
        </ResponsiveContainer>
        <div className="flex gap-4 mt-2 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-gen inline-block" /><DataTag type="medido" /></span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-purple inline-block border-t-2 border-dashed border-purple" /><DataTag type="modelado" /></span>
        </div>
      </Card>

      {/* Residual chart */}
      <Card className="p-5">
        <SectionHeader>Resíduo do Modelo (Medido − Modelado)</SectionHeader>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart syncId="model" data={residualData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} ticks={hourTicks(residualData as Record<string, unknown>[])} interval={0} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} unit=" kW" />
            <ReferenceLine y={0} stroke="var(--input)" strokeWidth={1} />
            <Tooltip content={<ChartTooltip formatter={(v: number) => [`${v.toFixed(2)} kW`, 'Resíduo']} />} />
            <Line isAnimationActive={false} type="monotone" dataKey="residual" stroke="var(--alert)" strokeWidth={1} dot={false} name="residual" />
          </LineChart>
        </ResponsiveContainer>
        <div className="mt-2 text-[11px] text-muted-foreground">
          O resíduo representa a diferença entre a medição e o modelo. Valores próximos de zero indicam bom ajuste. Padrões sistemáticos podem indicar necessidade de revisão de parâmetros.
        </div>
      </Card>
      </div>

      )}

      {/* Irradiance note */}
      <Card className="p-4">
        <div className="text-[12px] text-muted-foreground">
          <span className="text-alert font-medium">Nota importante:</span>{' '}
          GHI (Irradiância Horizontal Global, medida) e POA (Irradiância no Plano do Arranjo, modelada) são grandezas diferentes e não devem ser comparadas diretamente.
          A transposição de GHI para POA utiliza modelos de decomposição e transposição (ex.: Perez). {!isReal && <>POA modelada: <span className="font-mono">{residualData[20]?.poaModeled ?? '—'} W/m²</span> · </>}GHI medida: <span className="font-mono">{residualData[20]?.ghiMeasured ?? '—'} W/m²</span>.{isReal && ' Sem sensor POA, o modelo real usa GHI diretamente, o que tende a subestimar a irradiância no plano dos módulos.'}
        </div>
      </Card>
    </>
  );
}
