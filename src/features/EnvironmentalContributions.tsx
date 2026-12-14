import { energyParts } from '@/lib/energy-format';
import { useMemo, useState } from 'react';
import { Leaf } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { DatePeriodSelector, type DateGranularity } from '@/components/DatePeriodSelector';
import { MetricCard, Page, SectionHeader, Card } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { getPeriodData } from '@/lib/period-data';
import { axisDate, axisInterval } from '@/lib/date-format';
import { useRealDaily } from '@/lib/plant-real';

const factors = { carbon: .075, coal: .4, tree: 22, car: .192, gasolineCarbon: 2.31, home: 167, phone: .012, led: .009*4*365, campus: 620 };
export default function EnvironmentalContributions() {
  const [granularity, setGranularity] = useState<DateGranularity>('year');
  const [date, setDate] = useState('2026-01-01');
  const real = useRealDaily();
  const rows = useMemo(() => granularity === 'all' ? [2022,2023,2024,2025,2026].map(year => { const d = getPeriodData('ano', `${year}-01-01`, real); return { month: String(year), energy: d.energy, realDays: d.realDays }; }) : getPeriodData(granularity === 'day' ? 'dia' : granularity === 'week' ? 'semana' : granularity === 'month' ? 'mes' : 'ano', date, real).rows, [date, granularity, real]);
  const realDays = rows.reduce((s, r) => s + (r.realDays ?? 0), 0);
  const energy = rows.reduce((s,r) => s+r.energy,0);
  const carbon = energy*factors.carbon;
  return <Page>
    <div className="relative overflow-hidden rounded-xl border border-data/30 bg-gradient-to-r from-card via-data/10 to-gen/10 p-6">
      <Leaf className="pointer-events-none absolute -right-6 -top-6 h-40 w-40 text-gen/10" />
      <div className="relative flex flex-wrap items-start justify-between gap-5">
        <div>
          <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-gen"><Leaf className="h-4 w-4" />Impacto positivo</div>
          <h2 className="font-display text-2xl font-semibold text-foreground">Energia limpa que gera valor ambiental</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Equivalências estimadas a partir da energia produzida pela usina. Os resultados tornam o impacto da geração fotovoltaica mais tangível, sem substituir um inventário oficial de emissões.</p>
        </div>
        <DatePeriodSelector granularity={granularity} date={date} onGranularityChange={setGranularity} onDateChange={setDate} />
      </div>
    </div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <MetricCard label="Energia renovável" value={energyParts(energy).value} unit={energyParts(energy).unit} color="green" />
      <MetricCard label="CO₂e evitado" value={(carbon/1000).toFixed(2)} unit="t" color="green" />
      <MetricCard label="Carvão equivalente" value={(energy*factors.coal/1000).toFixed(1)} unit="t" color="dim" />
      <MetricCard label="Árvores equivalentes" value={Math.round(carbon/factors.tree).toLocaleString('pt-BR')} color="green" sub="Absorção anual, não plantio" />
      <MetricCard label="Gasolina equivalente" value={(carbon/factors.gasolineCarbon).toFixed(0)} unit="L" color="amber" sub="Equivalência de emissões" />
      <MetricCard label="Deslocamento equivalente" value={(carbon/factors.car/1000).toFixed(1)} unit="mil km" color="cyan" />
    </div>
    <Card className="p-5"><SectionHeader>Emissões evitadas por período</SectionHeader><ResponsiveContainer width="100%" height={240}><BarChart data={rows.map(r => ({...r, carbon:r.energy*factors.carbon/1000}))}><CartesianGrid stroke="var(--border)" vertical={false}/><XAxis dataKey="month" tickFormatter={axisDate} interval={axisInterval(rows.length)} tick={{fill:'var(--muted-foreground)',fontSize:10}}/><YAxis unit=" t" tick={{fill:'var(--muted-foreground)',fontSize:11}}/><Tooltip cursor={false} content={<ChartTooltip formatter={(v:number)=>[`${v.toFixed(3)} t CO₂e`,'Emissões evitadas']}/>}/><Bar activeBar={{ fillOpacity: 1, stroke: "var(--foreground)", strokeWidth: 1.5 }} isAnimationActive={false} dataKey="carbon" fill="var(--gen)" radius={[3,3,0,0]}/></BarChart></ResponsiveContainer></Card>
    <SectionHeader>Equivalências energéticas</SectionHeader><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[
      ['Residências-mês',energy/factors.home,'167 kWh por residência/mês'],['Cargas de celular',energy/factors.phone,'0,012 kWh por carga'],['Lâmpadas LED-ano',energy/factors.led,'9 W · 4 horas/dia'],['Dias equivalentes do campus',energy/factors.campus,'620 kWh/dia · hipótese demonstrativa'],
    ].map(([l,v,n])=><MetricCard key={String(l)} label={String(l)} value={Math.round(Number(v)).toLocaleString('pt-BR')} sub={String(n)} color="cyan" />)}</div>
    <div className="border-t border-border pt-5"><SectionHeader>Premissas de cálculo</SectionHeader><div className="grid gap-4 text-xs leading-6 text-muted-foreground md:grid-cols-3"><p>CO₂e: 0,075 kg/kWh. Carvão: 0,4 kg/kWh. Fatores demonstrativos, sem certificação ou inventário oficial de emissões.</p><p>Árvores: 22 kg CO₂/árvore/ano. Automóvel: 0,192 kg CO₂/km. Gasolina: 2,31 kg CO₂/L. São cenários alternativos, não impactos somáveis.</p><p>Não representa árvores plantadas, combustíveis efetivamente substituídos ou consumo medido do campus. Fatores devem ser validados para o contexto da usina.</p></div></div>
  </Page>;
}