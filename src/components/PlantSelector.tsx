import { ChevronDown, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

const plantDetails = [
  ['Potência DC', '140,25 kWp'],
  ['Potência AC', '119 kW'],
  ['Módulos fotovoltaicos', '425'],
  ['Potência dos módulos', '330 Wp'],
  ['Inversores', '4 unidades'],
];

export function PlantSelector() {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" aria-label="Selecionar usina" className="h-9 gap-2 px-3">
            <span className="whitespace-nowrap">Usina 119Kw 1</span><ChevronDown className="size-3.5 shrink-0" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Usina selecionada</DropdownMenuLabel>
          <DropdownMenuItem className="gap-2">Usina 119Kw 1</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="icon" className="size-9 shrink-0 text-foreground" aria-label="Dados gerais da usina" title="Dados gerais da usina"><Info className="h-4 w-4" /></Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] p-4">
          <div className="mb-4"><h2 className="font-display text-sm font-semibold">Usina 119Kw 1</h2><p className="text-xs text-muted-foreground">Dados gerais da usina</p></div>
          <dl className="divide-y divide-border">
            {plantDetails.map(([label, value]) => <div key={label} className="flex items-center justify-between gap-3 py-2.5 text-xs"><dt className="text-muted-foreground">{label}</dt><dd className="shrink-0 font-mono font-medium">{value}</dd></div>)}
          </dl>
        </PopoverContent>
      </Popover>
    </div>
  );
}