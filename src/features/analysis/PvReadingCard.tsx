import { useState } from 'react';
import { Portal } from '@radix-ui/react-hover-card';
import { HoverCard, HoverCardTrigger, HoverCardContent } from '@/components/ui/hover-card';
import { Button } from '@/components/ui/button';
import { coverageLabel, stringTone, toneChip } from '@/lib/coverage-tone';
import { formatWeather, weatherLocal } from '@/lib/weather-data';
import type { ChannelReading } from '@/lib/inverter.functions';

export function PvReadingCard({ inverterId, reading, expected, label = `PV${reading.channel}`, className = '' }: { inverterId: string; reading: ChannelReading; expected: number; label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const tone = stringTone(reading.hasData, reading.slots, expected);
  return <HoverCard open={open} onOpenChange={setOpen} openDelay={120} closeDelay={150}>
    <HoverCardTrigger asChild>
      <Button variant="ghost" size="sm" aria-label={`${inverterId} ${label}`} aria-expanded={open}
        onClick={() => setOpen(v => !v)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
        className={`h-7 min-w-10 rounded px-1.5 font-mono text-[11px] ${toneChip[tone]} ${className} hover:bg-data/20 hover:text-data hover:ring-1 hover:ring-data focus-visible:ring-data data-[state=open]:bg-data/20 data-[state=open]:text-data data-[state=open]:ring-1 data-[state=open]:ring-data`}>
        {label}
      </Button>
    </HoverCardTrigger>
    <Portal><HoverCardContent className="w-72 max-w-[calc(100vw-2rem)]" align="start" sideOffset={8}>
      <div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-mono text-sm font-semibold">{inverterId} · {label}</h3><span className={`text-[11px] ${toneChip[tone]} rounded px-2 py-1`}>{coverageLabel(tone)}</span></div>
      <dl className="space-y-2 text-xs">
        {[
          ['Última leitura', reading.lastReading ? weatherLocal(reading.lastReading) : 'Sem leitura no período'],
          ['Corrente', `${formatWeather(reading.current, 2)} A`],
          ['Tensão', `${formatWeather(reading.voltage, 2)} V`],
          ['Potência', `${formatWeather(reading.power, 3)} kW`],
          ['Corrente média do período', `${formatWeather(reading.meanCurrent, 2)} A`],
          ['Dados recebidos', expected > 0 ? `${formatWeather(reading.slots / expected * 100, 1)}%` : '—'],
          ['Blocos recebidos com sol', `${reading.slots.toLocaleString('pt-BR')} / ${expected.toLocaleString('pt-BR')}`],
        ].map(([label, value]) => <div key={label} className="flex items-start justify-between gap-3"><dt className="text-muted-foreground">{label}</dt><dd className="text-right font-mono">{value}</dd></div>)}
      </dl>
    </HoverCardContent></Portal>
  </HoverCard>;
}