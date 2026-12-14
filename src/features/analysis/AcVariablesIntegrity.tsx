import { useState } from 'react';
import { Portal } from '@radix-ui/react-hover-card';
import { useQuery } from '@tanstack/react-query';
import type { DateGranularity } from '@/components/DatePeriodSelector';
import { HoverCard, HoverCardTrigger, HoverCardContent } from '@/components/ui/hover-card';
import { Button } from '@/components/ui/button';
import { Card, SectionHeader } from '@/components/geraif';
import type { AcVarKey, AcVarStat, InverterCoverage as Coverage } from '@/lib/inverter.functions';
import { AC_VARS, acReceiptText, acValueText } from '@/lib/ac-vars';
import { coverageTone, toneText, type CoverageTone } from '@/lib/coverage-tone';
import { coverageQuery } from './InverterCoverage';

/** Recebimento e conteúdo de cada variável AC e de segurança nas leituras dos inversores com sol. */
export function AcVariablesIntegrity({ granularity, date }: { granularity: DateGranularity; date: string }) {
  const q = useQuery(coverageQuery(granularity, date));
  const [hover, setHover] = useState<string | null>(null);
  const [hoverInv, hoverKey] = (hover ?? '').split('|');
  return <Card className="p-5">
    <SectionHeader>Variáveis AC e de segurança</SectionHeader>
    {!q.data ? <p className="text-xs text-muted-foreground">{q.isError ? 'Não foi possível consultar.' : 'Carregando…'}</p> :
      <div className="period-table-scroll"><table className="w-full text-xs"><thead><tr>
        <th className="border-b border-border px-3 py-3 text-left font-medium text-muted-foreground">Variável</th>
        {q.data.map(c => <th key={c.inverterId} className={`border-b border-border px-3 py-3 text-right font-medium transition-colors ${hoverInv === c.inverterId ? 'text-data' : 'text-muted-foreground'}`}>{c.inverterId}</th>)}
      </tr></thead><tbody>{AC_VARS.map(v => <tr key={v.key} className="border-b border-border">
        <td className={`px-3 py-2 transition-colors ${hoverKey === v.key ? 'text-data' : ''}`}>{v.label}</td>
        {q.data.map(c => <AcCell key={c.inverterId} c={c} varKey={v.key} label={v.label} unit={v.unit} digits={v.digits}
          active={hover === `${c.inverterId}|${v.key}`} onActive={o => setHover(o ? `${c.inverterId}|${v.key}` : null)} />)}
      </tr>)}</tbody></table></div>}
  </Card>;
}

/** Célula interativa: destaca-se sob o mouse e abre o cartão com as leituras daquela variável no inversor. */
function AcCell({ c, varKey, label, unit, digits, active, onActive }: {
  c: Coverage; varKey: AcVarKey; label: string; unit: string; digits: number;
  active: boolean; onActive: (open: boolean) => void;
}) {
  const stat: AcVarStat = c.acVars[varKey];
  const total = c.acVars.total;
  const tone: CoverageTone = stat.got === 0 ? 'muted' : coverageTone(stat.got, total);
  return <td className="px-3 py-1 text-right">
    <HoverCard openDelay={60} closeDelay={120} onOpenChange={onActive}>
      <HoverCardTrigger asChild>
        <Button variant="ghost" type="button" aria-label={`${c.inverterId} · ${label}`}
          className={`h-6 w-16 rounded px-1 py-0 text-xs text-right font-mono justify-end hover:text-current hover:bg-data/15 hover:ring-1 hover:ring-inset hover:ring-data focus-visible:bg-data/15 focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-data focus-visible:outline-none data-[state=open]:bg-data/25 data-[state=open]:ring-1 data-[state=open]:ring-inset data-[state=open]:ring-data ${active ? 'bg-data/25 ring-1 ring-inset ring-data' : ''} ${stat.got === 0 ? 'text-muted-foreground' : toneText[tone]}`}>
          {acReceiptText(total, stat.got)}
        </Button>
      </HoverCardTrigger>
      <Portal><HoverCardContent className="w-56 max-w-[calc(100vw-2rem)] p-3 pointer-events-none" align="center" side="left" sideOffset={8}>
        <h3 className="mb-2 text-xs font-semibold">{c.inverterId} · {label}</h3>
        <dl className="space-y-1 text-xs">
          {[
            ['Recebidas / total', `${stat.got.toLocaleString('pt-BR')} / ${total.toLocaleString('pt-BR')}`],
            ['Média', acValueText(stat.mean, digits, unit)],
            ['Mínima', acValueText(stat.min, digits, unit)],
            ['Máxima', acValueText(stat.max, digits, unit)],
          ].map(([k, value]) => <div key={k} className="flex items-start justify-between gap-3"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-mono">{value}</dd></div>)}
        </dl>
      </HoverCardContent></Portal>
    </HoverCard>
  </td>;
}
