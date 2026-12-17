import { PiggyBank } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { A4_TARIFF, fmtBRL, revenue } from '@/lib/financial';
import { fmtEnergy } from '@/lib/energy-format';

export function RevenueIndicator({ energyKwh }: { energyKwh: number }) {
  const value = revenue(energyKwh);
  return <Popover>
    <PopoverTrigger asChild>
      <button type="button" aria-label="Receita gerada: ver cálculo"
        className="flex h-12 min-w-[200px] items-center rounded-lg border border-gen/25 bg-gradient-to-r from-card via-card to-gen/10 px-5 py-0 text-left transition-colors hover:border-gen/50">
        <div className="grid gap-0.5">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-gen">
            <PiggyBank className="size-4" />Receita gerada
          </span>
          <span className="font-mono text-base font-semibold leading-tight text-foreground">{fmtBRL(value)}</span>
        </div>
      </button>
    </PopoverTrigger>
    <PopoverContent align="start" className="w-72 space-y-2 text-xs">
      <p className="font-semibold text-foreground">Como a receita é calculada</p>
      <div className="flex justify-between"><span className="text-muted-foreground">Energia gerada</span><span className="font-mono">{fmtEnergy(energyKwh)}</span></div>
      <div className="flex justify-between"><span className="text-muted-foreground">Tarifa</span><span className="font-mono">{fmtBRL(A4_TARIFF)}/kWh</span></div>
      <div className="flex justify-between border-t border-border pt-2"><span className="text-muted-foreground">Receita</span><span className="font-mono text-foreground">{fmtBRL(value)}</span></div>
      <p className="text-muted-foreground">Tarifa EDP ES do Grupo A4 Verde, horário fora de ponta, com bandeira verde e sem ICMS. É a energia que o campus deixa de comprar.</p>
    </PopoverContent>
  </Popover>;
}
