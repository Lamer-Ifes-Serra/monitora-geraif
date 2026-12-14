import { getDayData, PLANT } from '@/data/simulatedData';
import { weekDates } from '@/components/DatePeriodSelector';

export type Period = 'dia' | 'semana' | 'mes' | 'ano' | 'todos';
export const DEMO_DATE = '2026-10-01';
export const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
export function periodDates(period: Period, date: string): string[] {
  const [year = 2026, month = 10] = date.split('-').map(Number);
  if (period === 'todos') return [2022, 2023, 2024, 2025, 2026].flatMap(y => periodDates('ano', `${y}-01-01`));
  if (period === 'dia') return [date];
  if (period === 'semana') return weekDates(date);
  const first = period === 'ano' ? 1 : month;
  const last = period === 'ano' ? 12 : month;
  return Array.from({ length: last - first + 1 }, (_, i) => first + i).flatMap(m =>
    Array.from({ length: new Date(year, m, 0).getDate() }, (_, i) => `${year}-${String(m).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`));
}
/** Dias com medição real da usina: energia (kWh) e irradiação (kWh/m², null se a estação faltou). */
export type RealDaily = Record<string, { energy: number; irradiation: number | null; availability?: number }>;
/** Potência DC das medições reais (mantida igual a PLANT_KWP em plant-real). */
const REAL_KWP = 119;

export function dayMetrics(date: string, real?: RealDaily) {
  const r = real?.[date];
  if (r) {
    const sim = r.irradiation === null ? simDayMetrics(date) : null;
    const yr = r.irradiation ?? sim!.yr;
    const yf = r.energy / REAL_KWP;
    return { energy: r.energy, yr, yf, pr: yr ? yf / yr : 0, availability: r.availability ?? NaN, cf: r.energy / (REAL_KWP * 24), real: true };
  }
  return { ...simDayMetrics(date), real: false };
}
function simDayMetrics(date: string) {
  const data = getDayData(date);
  const energy = data.at(-1)?.energy ?? 0;
  const yr = data.reduce((sum, d, i) => sum + (i ? (d.ghi1 + (data[i - 1]?.ghi1 ?? 0)) / 2 * 15 / 60 / 1000 : 0), 0);
  const yf = energy / PLANT.dcPower;
  return { energy, yr, yf, pr: yr ? yf / yr : 0, availability: 98 + (Number(date.replaceAll('-', '')) % 13) / 10, cf: energy / (PLANT.acPower * 24) };
}
export function aggregateMetrics(dates: string[], real?: RealDaily) {
  const days = dates.map(d => dayMetrics(d, real));
  const energy = days.reduce((s, d) => s + d.energy, 0);
  const yr = days.reduce((s, d) => s + d.yr, 0);
  const yf = days.reduce((s, d) => s + d.yf, 0);
  const avail = days.map(d => d.availability).filter(Number.isFinite);
  const cf = days.reduce((s, d) => s + d.cf, 0) / (days.length || 1);
  const realDays = days.filter(d => d.real).length;
  return { energy, yr, yf, pr: yr ? yf / yr : 0, availability: avail.length ? avail.reduce((s, v) => s + v, 0) / avail.length : NaN, cf, realDays };
}
export function getPeriodData(period: Period, date: string, real?: RealDaily) {
  const dates = periodDates(period, date);
  const rows = period === 'todos' ? [2022, 2023, 2024, 2025, 2026].map(y => ({ month: String(y), ...aggregateMetrics(dates.filter(d => d.startsWith(String(y))), real) })) : period === 'ano' ? MONTH_NAMES.map((month, i) => {
    const group = dates.filter(d => Number(d.slice(5, 7)) === i + 1);
    return { month, ...aggregateMetrics(group, real) };
  }) : dates.map(d => ({ month: d.split('-').reverse().join('/'), ...dayMetrics(d, real), realDays: real?.[d] ? 1 : 0 }));
  return { dates, rows, ...aggregateMetrics(dates, real) };
}
export function getWeatherPeriod(period: Period, date: string) {
  const dates = periodDates(period, date);
  const dayRows = (d: string) => getDayData(d).map((r, i) => ({ ...r,
    windSpeed: 1.4 + ((Number(d.replaceAll('-', '')) + i * 7) % 30) / 10,
    windDir: (Number(d.slice(-2)) * 17 + i * 3) % 360,
    humidity: 45 + ((Number(d.slice(-2)) + i) % 25),
    pressure: 1007 + ((Number(d.slice(-2)) + i) % 12),
    precipitation: Number(d.slice(-2)) % 7 === 0 ? 0.2 : 0,
  }));
  const average = (group: ReturnType<typeof dayRows>) => {
    const base = group[0];
    if (!base) return dayRows(date)[0];
    const avg = (key: 'ghi1' | 'ghi2' | 'tamb' | 'tmod' | 'pac' | 'windSpeed' | 'windDir' | 'humidity' | 'pressure') => group.reduce((s, r) => s + r[key], 0) / group.length;
    return { ...base, ghi1: avg('ghi1'), ghi2: avg('ghi2'), tamb: avg('tamb'), tmod: avg('tmod'), pac: avg('pac'), windSpeed: avg('windSpeed'), windDir: avg('windDir'), humidity: avg('humidity'), pressure: avg('pressure'), precipitation: group.reduce((s, r) => s + r.precipitation, 0) };
  };
  const all = dates.flatMap(dayRows);
  const rows = period === 'dia' ? all : (period === 'mes' || period === 'semana') ? dates.flatMap(d => {
    const row = average(dayRows(d));
    return row ? [{ ...row, time: d.slice(-2) }] : [];
  }) : period === 'todos' ? [2022, 2023, 2024, 2025, 2026].flatMap(y => {
    const row = average(dates.filter(d => d.startsWith(String(y))).flatMap(dayRows));
    return row ? [{ ...row, time: String(y) }] : [];
  }) : MONTH_NAMES.flatMap((month, i) => {
    const row = average(dates.filter(d => Number(d.slice(5, 7)) === i + 1).flatMap(dayRows));
    return row ? [{ ...row, time: month }] : [];
  });
  return { rows, summary: average(all) };
}