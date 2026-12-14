/** Duration bands use 15-minute telemetry blocks; months/years are duration units. */
export const GAP_PERIODS = [
  { id: 'minutes', label: 'Gaps de minutos', range: 'Menos de 1 hora', minimum: 0 },
  { id: 'hours', label: 'Gaps de horas', range: 'De 1 hora a menos de 1 dia', minimum: 60 },
  { id: 'days', label: 'Gaps de dias', range: 'De 1 dia a menos de 30 dias', minimum: 1440 },
  { id: 'months', label: 'Gaps de meses', range: 'De 30 dias a menos de 365 dias', minimum: 43200 },
  { id: 'years', label: 'Gaps de anos', range: '365 dias ou mais', minimum: 525600 },
] as const;

export function gapPeriod(blocks: number): typeof GAP_PERIODS[number]['id'] {
  const minutes = blocks * 15;
  for (const period of [...GAP_PERIODS].reverse()) {
    if (minutes >= period.minimum) return period.id;
  }
  return 'minutes';
}

export const gapsNeedScroll = (count: number): boolean => count > 5;

export function gapDuration(blocks: number): string {
  let minutes = blocks * 15;
  const parts: string[] = [];
  for (const [size, label] of [[525600, 'ano'], [43200, 'mês'], [1440, 'dia'], [60, 'h'], [1, 'min']] as const) {
    const amount = Math.floor(minutes / size);
    if (amount > 0) parts.push(`${amount} ${amount > 1 && label === 'ano' ? 'anos' : amount > 1 && label === 'mês' ? 'meses' : amount > 1 && label === 'dia' ? 'dias' : label}`);
    minutes %= size;
  }
  return parts.join(' ') || '0 min';
}