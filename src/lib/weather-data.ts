import { weekDates, weekStart, type DateGranularity } from '@/components/DatePeriodSelector';

export const WEATHER_PAGE_SIZE = 192;
export type WeatherSearch = { granularity: DateGranularity; date: string; page: number; tab: 'main' | 'more' };
export type WeatherRow = { reading_at: string; station: string } & Record<string, number | string | null>;
export type WeatherStat = { mean: number | null; min: number | null; max: number | null; valid: number; received: number; sum: number | null };
/** Receipt integrity includes night and zero readings; daylight statistics are separate. */
export function weatherIntegrity(stat: WeatherStat | undefined, total: number) {
  const received = stat?.received ?? 0;
  return { received, missing: total - received, availability: total > 0 ? received / total * 100 : null };
}
export type WeatherSummary = { count: number; first: string | null; last: string | null; stats: Record<string, WeatherStat>; sensorMae: number | null; sensorPairs: number; deltaTemp: number | null };
export type WeatherColor = 'amber' | 'cyan' | 'orange' | 'red' | 'green' | 'purple' | 'txt';
export type WeatherMetric = { key: string; label: string; unit: string; color: WeatherColor; secondary?: boolean; single?: boolean; circular?: boolean; cumulative?: boolean; };

export const WEATHER_METRICS: WeatherMetric[] = [
  { key: 'ghi_pyra', label: 'GHI LPPYRA02', unit: 'W/m²', color: 'amber' },
  { key: 'ghi_net', label: 'GHI LPNET14', unit: 'W/m²', color: 'orange' },
  { key: 'air_temp', label: 'Temperatura ambiente', unit: '°C', color: 'red' },
  { key: 'humidity', label: 'Umidade relativa', unit: '%', color: 'cyan' },
  { key: 'wind_speed', label: 'Velocidade do vento', unit: 'm/s', color: 'cyan' },
  { key: 'wind_dir', label: 'Direção do vento', unit: '°', color: 'purple', circular: true },
  { key: 'pressure', label: 'Pressão atmosférica', unit: 'hPa', color: 'txt' },
  { key: 'precipitation', label: 'Precipitação', unit: 'mm', color: 'green', single: true, cumulative: true },
  { key: 'internal_temp', label: 'Temperatura interna', unit: '°C', color: 'orange', single: true, secondary: true },
  { key: 'ntc_temp', label: 'Temperatura NTC · LPNET14', unit: '', color: 'red', secondary: true },
  { key: 'reflected', label: 'Radiação refletida', unit: '', color: 'amber', secondary: true },
  { key: 'ir', label: 'Radiação IV', unit: '', color: 'purple', secondary: true },
  { key: 'spf', label: 'Radiação SPF', unit: '', color: 'green', secondary: true },
  { key: 'net_rad', label: 'Radiação solar líquida', unit: '', color: 'cyan', secondary: true },
  { key: 'soil_temp', label: 'Temperatura do solo', unit: '°C', color: 'txt', secondary: true },
  { key: 'soil_moisture', label: 'Umidade do solo', unit: '', color: 'orange', secondary: true },
];

const CARDINALS = ['N','NNE','NE','ENE','L','LSE','SE','SSE','S','SSO','SO','OSO','O','ONO','NO','NNO'];
/** Converte graus (0–360) no rumo da rosa dos ventos de 16 pontos (pt-BR). */
export const CARDINAL_NAMES: Record<string, string> = { N: 'Norte', NNE: 'Norte-nordeste', NE: 'Nordeste', ENE: 'Leste-nordeste', L: 'Leste', LSE: 'Leste-sudeste', SE: 'Sudeste', SSE: 'Sul-sudeste', S: 'Sul', SSO: 'Sul-sudoeste', SO: 'Sudoeste', OSO: 'Oeste-sudoeste', O: 'Oeste', ONO: 'Oeste-noroeste', NO: 'Noroeste', NNO: 'Norte-noroeste' };
export const CARDINAL_LIST = CARDINALS;
export function cardinal(deg: number | null | undefined) { return deg == null || !Number.isFinite(deg) ? '' : CARDINALS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16]!; }
export const DAYLIGHT_KEYS = ['ghi_pyra', 'ghi_net', 'reflected', 'ir', 'spf'];
export function metricColumn(metric: WeatherMetric) { return metric.single ? metric.key : `${metric.key}_avg`; }
export function formatWeather(value: number | null | undefined, digits = 1) {
  return value == null || !Number.isFinite(value) ? '—' : value.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
export function weatherLocal(utc: string, onlyTime = false) {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', ...(onlyTime ? {} : { year: 'numeric', month: '2-digit', day: '2-digit' }), hour: '2-digit', minute: '2-digit' }).format(new Date(utc));
}
export function localDate(utc: string) { return new Date(Date.parse(utc) - 3 * 3600000).toISOString().slice(0, 10); }
export function validWeatherDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && Number(value.slice(0, 4)) >= 2022 && Number(value.slice(0, 4)) <= 2100;
}
export function weatherBounds(granularity: DateGranularity, date: string) {
  if (granularity === 'all') return { start: null, end: null };
  if (granularity === 'week') { const [y = 2026, m = 1, d = 1] = weekStart(date).split('-').map(Number); const s = Date.UTC(y, m - 1, d, 3); return { start: new Date(s).toISOString(), end: new Date(s + 7 * 86400000).toISOString() }; }
  const [year = 2026, month = 1, day = 1] = date.split('-').map(Number);
  const start = Date.UTC(year, granularity === 'year' ? 0 : month - 1, granularity === 'day' ? day : 1, 3);
  const end = granularity === 'day' ? start + 86400000 : granularity === 'month' ? Date.UTC(year, month, 1, 3) : Date.UTC(year + 1, 0, 1, 3);
  return { start: new Date(start).toISOString(), end: new Date(end).toISOString() };
}
export function validMean(values: (number | null)[]) {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
}
export function circularMean(values: (number | null)[]) {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (!valid.length) return null;
  const x = valid.reduce((s, d) => s + Math.cos(d * Math.PI / 180), 0);
  const y = valid.reduce((s, d) => s + Math.sin(d * Math.PI / 180), 0);
  if (Math.hypot(x, y) / valid.length < 1e-6) return null;
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
export function weatherChartRows(rows: WeatherRow[]) {
  const result: WeatherRow[] = [];
  rows.forEach((row, i) => {
    const previous = rows[i - 1];
    if (previous && Date.parse(row.reading_at) - Date.parse(previous.reading_at) > 20 * 60000) {
      const gap = Object.fromEntries(Object.keys(row).map(key => [key, null]));
      result.push({ ...gap, station: row.station, reading_at: new Date(Date.parse(previous.reading_at) + 15 * 60000).toISOString() });
    }
    // Radiação: leituras sem sol (≤ 5 W/m²) ficam fora do gráfico, como nos resumos.
    const sun = (k: string) => { const v = row[k]; return typeof v === 'number' && v > 5; };
    const anySun = sun('ghi_pyra_avg') || sun('ghi_net_avg');
    const masked: WeatherRow = { ...row };
    for (const key of Object.keys(row)) {
      const own = key.startsWith('ghi_pyra') ? sun('ghi_pyra_avg') : key.startsWith('ghi_net') ? sun('ghi_net_avg') : /^(reflected|ir|spf)_/.test(key) ? anySun : true;
      if (!own) masked[key] = /_(avg|inst)$/.test(key) ? 0 : null;
    }
    result.push(masked);
  });
  return result;
}
export type WeatherPoint = WeatherRow & { x: string; label: string };
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
/** Fills every day of the month, month of the year or year of the history, keeping missing buckets empty. */
export function weatherBuckets(granularity: 'week' | 'month' | 'year' | 'all', date: string, series: WeatherRow[], lastYear: number) {
  const byKey = new Map(series.map(r => [String(r['bucket']), r]));
  const y = Number(date.slice(0, 4)); const m = Number(date.slice(5, 7));
  const keys = granularity === 'week' ? weekDates(date) : granularity === 'month' ? Array.from({ length: new Date(Date.UTC(y, m, 0)).getUTCDate() }, (_, i) => `${date.slice(0, 7)}-${String(i + 1).padStart(2, '0')}`)
    : granularity === 'year' ? Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}-01`)
    : Array.from({ length: Math.max(1, lastYear - 2022 + 1) }, (_, i) => `${2022 + i}-01-01`);
  return keys.map(key => {
    const x = granularity === 'month' || granularity === 'week' ? `${key.slice(8)}/${key.slice(5, 7)}` : granularity === 'year' ? MONTHS[Number(key.slice(5, 7)) - 1] ?? key : key.slice(0, 4);
    const label = granularity === 'month' || granularity === 'week' ? `${key.slice(8)}/${key.slice(5, 7)}/${key.slice(0, 4)}` : granularity === 'year' ? `${x}/${key.slice(0, 4)}` : key.slice(0, 4);
    return { station: '', reading_at: key, ...(byKey.get(key) ?? {}), x, label } as WeatherPoint;
  });
}
