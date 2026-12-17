import { CalendarDays, ChevronDown } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
export type DateGranularity = 'day' | 'week' | 'month' | 'year' | 'all';
/** Segunda-feira (yyyy-MM-dd) da semana ISO que contém a data. */
export function weekStart(date: string) { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); }
/** Os 7 dias (segunda a domingo) da semana da data. */
export function weekDates(date: string) { const s = new Date(`${weekStart(date)}T12:00:00Z`); return Array.from({ length: 7 }, (_, i) => new Date(s.getTime() + i * 86400000).toISOString().slice(0, 10)); }
/** Número da semana ISO 8601. */
export function isoWeek(date: string) { const t = new Date(`${weekStart(date)}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + 3); return 1 + Math.floor((t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1, 12)) / 86400000 / 7); }
export function weekLabel(date: string) { const w = weekDates(date); const f = (x: string) => `${x.slice(8)}/${x.slice(5, 7)}`; return `Sem. ${isoWeek(date)} · ${f(w[0]!)} a ${f(w[6]!)}/${w[6]!.slice(0, 4)}`; }
/** Intervalo [início, fim] (yyyy-MM-dd) coberto pelo período selecionado. */
export function periodRange(g: DateGranularity, date: string): { start: string; end: string } {
  if (g === 'day') return { start: date, end: date };
  if (g === 'week') { const w = weekDates(date); return { start: w[0]!, end: w[6]! }; }
  const y = Number(date.slice(0, 4)), m = Number(date.slice(5, 7));
  if (g === 'month') return { start: `${date.slice(0, 7)}-01`, end: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) };
  if (g === 'year') return { start: `${y}-01-01`, end: `${y}-12-31` };
  return { start: '2022-01-01', end: '2026-12-31' };
}
const years = [2022, 2023, 2024, 2025, 2026];
const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export function DatePeriodSelector({ granularity, date, onGranularityChange, onDateChange, label = 'Período analisado', hideAll = false }: {
  granularity: DateGranularity; date: string; onGranularityChange: (v: DateGranularity) => void; onDateChange: (v: string) => void; label?: string; hideAll?: boolean;
}) {
  const selected = new Date(`${date}T12:00:00`);
  const unit = granularity === 'day' ? 'dia' : granularity === 'week' ? 'semana' : granularity === 'month' ? 'mês' : 'ano';
  return <div className="grid min-w-0 gap-1.5" role="group" aria-label={label}>
    <span className="text-[11px] text-white">{label}</span>
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex h-12 items-center rounded-md border border-border bg-card p-1">
        {(['day', 'week', 'month', 'year', 'all'] as const).filter(g => !(hideAll && g === 'all')).map((g, i) => <Button key={g} type="button" variant={g === granularity ? 'secondary' : 'ghost'} size="sm" className="h-10 px-3" aria-pressed={g === granularity} onClick={() => onGranularityChange(g)}>{['Dia', 'Semana', 'Mês', 'Ano', 'Todos'][i]}</Button>)}
      </div>
      {granularity === 'all' ? <div className="flex h-12 items-center gap-2 rounded-md border border-border bg-card px-3 text-xs"><CalendarDays className="h-4 w-4 text-data"/>2022 — 2026</div> : granularity === 'day' || granularity === 'week' ? <div className="flex h-12 items-center rounded-md border border-border bg-card p-1">
      <Popover>
        <PopoverTrigger asChild><Button variant="ghost" className={`h-10 justify-between px-3 text-xs ${granularity === 'week' ? 'w-52 gap-3' : 'w-40 gap-2 font-mono'}`} aria-label={`${label}: escolher ${unit}`}><span className="flex items-center gap-2"><CalendarDays className="text-data"/>{granularity === 'week' ? <span className="flex min-w-0 flex-col items-start gap-0.5 leading-none"><span className="text-[10px] font-semibold text-muted-foreground">Semana {isoWeek(date)}</span><span className="font-mono text-xs text-foreground">{weekLabel(date).split(' · ')[1]}</span></span> : format(selected, 'dd/MM/yyyy')}</span><ChevronDown className="text-muted-foreground"/></Button></PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0"><Calendar mode="single" locale={ptBR} selected={selected} defaultMonth={selected} captionLayout="dropdown" startMonth={new Date(2022, 0)} endMonth={new Date(2026, 11)} weekStartsOn={1} modifiers={granularity === 'week' ? { week: weekDates(date).map(x => new Date(`${x}T12:00:00`)) } : undefined} modifiersClassNames={{ week: 'bg-accent text-accent-foreground rounded-none' }} onSelect={v => { if (v) onDateChange(granularity === 'week' ? weekStart(format(v, 'yyyy-MM-dd')) : format(v, 'yyyy-MM-dd')); }} className="pointer-events-auto"/></PopoverContent>
      </Popover>
      </div> : <>
        {granularity === 'month' && <div className="flex h-12 items-center rounded-md border border-border bg-card p-1"><Select value={date.slice(5,7)} onValueChange={m => onDateChange(`${date.slice(0,4)}-${m}-01`)}><SelectTrigger aria-label={`${label}: mês`} className="h-10 w-36 border-0 bg-transparent shadow-none text-xs"><SelectValue/></SelectTrigger><SelectContent>{months.map((m,i) => <SelectItem key={m} value={String(i+1).padStart(2,'0')}>{m}</SelectItem>)}</SelectContent></Select></div>}
        <div className="flex h-12 items-center rounded-md border border-border bg-card p-1"><Select value={date.slice(0,4)} onValueChange={y => onDateChange(`${y}-${granularity === 'month' ? date.slice(5,7) : '01'}-01`)}><SelectTrigger aria-label={`${label}: ano`} className="h-10 w-24 border-0 bg-transparent font-mono text-xs shadow-none"><SelectValue/></SelectTrigger><SelectContent>{years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent></Select></div>
      </>}
    </div>
  </div>;
}