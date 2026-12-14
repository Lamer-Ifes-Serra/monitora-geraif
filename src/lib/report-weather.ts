import { WEATHER_METRICS, metricColumn } from '@/lib/weather-data';
import type { ReportColumn, ReportValue } from '@/lib/reports';

const EXISTING_METRICS = new Set(['ghi_pyra', 'ghi_net', 'air_temp', 'ntc_temp', 'humidity', 'wind_speed', 'wind_dir', 'precipitation']);
const EXTRA_METRICS = WEATHER_METRICS.filter(metric => !EXISTING_METRICS.has(metric.key));

/** Remaining station variables use the same columns in original and SQL-aggregated readings. */
export function extraWeatherColumns(): ReportColumn[] {
  return EXTRA_METRICS.map(metric => ({ key: metric.key, label: `${metric.label}${metric.unit ? ` (${metric.unit})` : ''}`, digits: 2 }));
}

export function extraWeatherValues(reading: Record<string, unknown>): Record<string, ReportValue> {
  return Object.fromEntries(EXTRA_METRICS.map(metric => {
    const raw = reading[metricColumn(metric)];
    const value = raw === null || raw === undefined || raw === '' ? null : Number(raw);
    return [metric.key, value !== null && Number.isFinite(value) ? Math.round(value * 100) / 100 : null];
  }));
}