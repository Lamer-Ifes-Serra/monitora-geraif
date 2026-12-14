import { PLANT } from '@/data/simulatedData';
import { getPeriodData, periodDates, type Period, type RealDaily } from '@/lib/period-data';

/** Produtividade específica anual de referência (kWh/kWp/ano). */
export const DEFAULT_SPECIFIC_YIELD = 1700;
/** Pesos sazonais mensais (hemisfério sul, jan→dez). */
export const MONTH_WEIGHTS = [1.12, 1.1, 1.05, 0.95, 0.88, 0.82, 0.85, 0.92, 0.95, 1.02, 1.08, 1.1];
const WEIGHT_SUM = MONTH_WEIGHTS.reduce((a, b) => a + b, 0);

export function annualGoal(specificYield = DEFAULT_SPECIFIC_YIELD) {
  return PLANT.dcPower * specificYield;
}

export function dailyGoal(date: string, specificYield = DEFAULT_SPECIFIC_YIELD) {
  const [y = 2026, m = 1] = date.split('-').map(Number);
  const days = new Date(y, m, 0).getDate();
  return (annualGoal(specificYield) * (MONTH_WEIGHTS[m - 1] ?? 1)) / WEIGHT_SUM / days;
}

export function periodGoal(dates: string[], specificYield = DEFAULT_SPECIFIC_YIELD) {
  return dates.reduce((s, d) => s + dailyGoal(d, specificYield), 0);
}

/** PR de referência para a geração esperada pelo clima. */
export const CLIMATE_PR = 0.8;
export const CLIMATE_KWP = 119;

/** Energia esperada pelo clima: kWp × irradiação medida × PR de referência; null sem medição. */
export function climateExpected(dates: string[], real?: RealDaily) {
  let sum = 0, n = 0;
  for (const d of dates) {
    const h = real?.[d]?.irradiation;
    if (h == null) continue;
    sum += CLIMATE_KWP * h * CLIMATE_PR; n++;
  }
  return n ? sum : null;
}

export function goalReport(period: Period, date: string, specificYield = DEFAULT_SPECIFIC_YIELD, real?: RealDaily) {
  const data = getPeriodData(period, date, real);
  const goal = periodGoal(data.dates, specificYield);
  const groups = period === 'todos'
    ? [2022, 2023, 2024, 2025, 2026].map(y => data.dates.filter(d => d.startsWith(String(y))))
    : period === 'ano'
      ? Array.from({ length: 12 }, (_, i) => data.dates.filter(d => Number(d.slice(5, 7)) === i + 1))
      : data.dates.map(d => [d]);
  const rows = data.rows.map((r, i) => {
    const g = periodGoal(groups[i] ?? [], specificYield);
    const c = climateExpected(groups[i] ?? [], real);
    return { label: r.month, clima: c === null ? null : +c.toFixed(1), realizado: +r.energy.toFixed(1), meta: +g.toFixed(1), atingido: g ? +((r.energy / g) * 100).toFixed(1) : 0 };
  });
  return { goal, realized: data.energy, achievement: goal ? (data.energy / goal) * 100 : 0, gap: data.energy - goal, rows, climate: climateExpected(data.dates, real), realDays: data.realDays, days: periodDates(period, date).length };
}
