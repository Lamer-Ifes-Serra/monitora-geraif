import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { DateGranularity } from '@/components/DatePeriodSelector';
import { Card, SectionHeader } from '@/components/geraif';
import { getGapsOutliers } from '@/lib/inverter.functions';
import { weatherLocal } from '@/lib/weather-data';
import { GAP_PERIODS, gapDuration as duration, gapPeriod, gapsNeedScroll } from '@/lib/gap-periods';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

/** Lacunas de recebimento e valores suspeitos (fora da faixa física ou congelados) no período da página. */
export function GapsOutliers({ granularity, date, children }: { granularity: DateGranularity; date: string; children?: ReactNode }) {
  const [selectedPeriod, setSelectedPeriod] = useState('minutes');
  const q = useQuery({ queryKey: ['gaps-outliers', 'complete', granularity, date], queryFn: () => getGapsOutliers({ data: { granularity, date } }), enabled: Boolean(date), staleTime: 300000 });
  const d = q.data;
  return <div className="grid items-start gap-4 xl:grid-cols-2">
    <Card className="p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <SectionHeader className="mb-0">Lacunas de dados</SectionHeader>
        <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
          <SelectTrigger aria-label="Duração das lacunas" className="ml-auto h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>{GAP_PERIODS.map(period => <SelectItem key={period.id} value={period.id}>{period.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {!d ? <p className="text-xs text-muted-foreground">{q.isError ? 'Não foi possível consultar.' : 'Carregando…'}</p> : d.gapCount === 0 ? <p className="text-xs text-gen">Nenhuma lacuna no período.</p> : <>
        <div className="mb-3 text-xs"><span className="font-mono text-alert">{d.gapCount.toLocaleString('pt-BR')}</span> lacunas · <span className="font-mono">{duration(d.gapBlocks)}</span> sem dados</div>
        <div>{GAP_PERIODS.filter(period => period.id === selectedPeriod).map(period => {
          const gaps = d.gaps.filter(g => gapPeriod(g.blocks) === period.id);
          return <section key={period.id} aria-label={period.label}>
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold">{period.label}</h3>
              <span className="text-[10px] text-muted-foreground">{period.range}</span>
            </div>
            {gaps.length === 0 ? <p className="text-[11px] text-muted-foreground">Nenhuma lacuna nesta faixa.</p> :
              <div className={`overflow-auto [scrollbar-gutter:stable] ${gapsNeedScroll(gaps.length) ? 'max-h-[19.5rem]' : ''}`}><table className="w-full text-xs"><thead className="sticky top-0 z-10 bg-card"><tr className="h-8">{['Origem', 'Início', 'Fim', 'Duração'].map(h => <th key={h} className="border-b border-border px-3 py-1 text-left font-medium text-muted-foreground">{h}</th>)}</tr></thead>
                <tbody>{gaps.map(g => <tr key={`${g.source}${g.start}`} className="h-14 border-b border-border"><td className="px-3 py-2">{g.source}</td><td className="px-3 py-2 font-mono">{weatherLocal(g.start)}</td><td className="px-3 py-2 font-mono">{weatherLocal(g.end)}</td><td className="px-3 py-2 font-mono text-alert">{duration(g.blocks)}</td></tr>)}</tbody></table></div>}
          </section>;
        })}</div>
      </>}
    </Card>
    <div className="min-w-0 space-y-4">
      <Card className="p-5">
      <SectionHeader className="mb-1">Valores suspeitos</SectionHeader>
      <p className="mb-3 text-[11px] text-muted-foreground">Leituras recebidas fora da faixa física ou repetidas sem variação.</p>
      {!d ? <p className="text-xs text-muted-foreground">{q.isError ? 'Não foi possível consultar.' : 'Carregando…'}</p> : d.outliers.length === 0 ? <p className="text-xs text-gen">Nenhum valor suspeito no período.</p> :
        <div className="period-table-scroll"><table className="w-full text-xs"><thead><tr>{['Origem', 'Verificação', 'Ocorrências', 'Última'].map(h => <th key={h} className="border-b border-border px-3 py-2 text-left font-medium text-muted-foreground">{h}</th>)}</tr></thead>
          <tbody>{d.outliers.map(o => <tr key={`${o.source}${o.rule}`} className="border-b border-border"><td className="px-3 py-2">{o.source}</td><td className="px-3 py-2">{o.rule}</td><td className="px-3 py-2 font-mono text-irr">{o.count.toLocaleString('pt-BR')}</td><td className="px-3 py-2 font-mono">{o.last ? weatherLocal(o.last) : '—'}</td></tr>)}</tbody></table></div>}
      </Card>
      {children}
    </div>
  </div>;
}
