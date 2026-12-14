export type DailyEnergy = { date: string; energy: number };

/** Daily matching stays independent of the monthly/yearly chart aggregation. */
export function comparisonConsistency(current: DailyEnergy[], reference: DailyEnergy[], calendarMatch = false) {
  const calendar = new Map<string, number[]>();
  for (const row of reference) {
    if (!Number.isFinite(row.energy) || row.energy < 0) continue;
    const key = row.date.slice(5);
    calendar.set(key, [...(calendar.get(key) ?? []), row.energy]);
  }
  const groups = {
    surplus: { count: 0, sumPercent: 0 },
    inline: { count: 0, sumPercent: 0 },
    deficit: { count: 0, sumPercent: 0 },
  };
  const losses: number[] = [];
  let excluded = 0;
  current.forEach((row, index) => {
    const matches = calendar.get(row.date.slice(5));
    const base = calendarMatch
      ? matches?.length ? matches.reduce((sum, v) => sum + v, 0) / matches.length : undefined
      : reference[index]?.energy;
    if (!Number.isFinite(row.energy) || row.energy < 0 || base == null || !Number.isFinite(base) || base <= 0) {
      excluded++;
      return;
    }
    const delta = row.energy - base;
    const percent = delta / base * 100;
    const group = groups[percent > 5 ? 'surplus' : percent < -5 ? 'deficit' : 'inline'];
    group.count++;
    group.sumPercent += percent;
    if (delta < 0) losses.push(-delta);
  });
  const total = groups.surplus.count + groups.inline.count + groups.deficit.count;
  const lossTotal = losses.reduce((sum, value) => sum + value, 0);
  const strongest = losses.sort((a, b) => b - a).slice(0, 3);
  return {
    groups, total, excluded,
    concentratedDays: strongest.length,
    lossConcentration: lossTotal ? strongest.reduce((sum, value) => sum + value, 0) / lossTotal * 100 : 0,
  };
}