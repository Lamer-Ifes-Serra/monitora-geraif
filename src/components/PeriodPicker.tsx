import { DatePeriodSelector, type DateGranularity } from '@/components/DatePeriodSelector';
import type { Period } from '@/lib/period-data';

export function PeriodPicker({ period, date, onPeriod, onDate, label = 'Período analisado', hideAll }: {
  period: Period; date: string; onPeriod: (p: Period) => void; onDate: (d: string) => void; label?: string; hideAll?: boolean;
}) {
  const toGranularity: Record<Period, DateGranularity> = { dia: 'day', semana: 'week', mes: 'month', ano: 'year', todos: 'all' };
  const toPeriod: Record<DateGranularity, Period> = { day: 'dia', week: 'semana', month: 'mes', year: 'ano', all: 'todos' };
  return <DatePeriodSelector granularity={toGranularity[period]} date={date} onGranularityChange={g => onPeriod(toPeriod[g])} onDateChange={onDate} label={label} hideAll={hideAll ?? false}/>;
}