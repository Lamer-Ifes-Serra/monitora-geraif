import { describe, expect, it } from 'vitest';
import { circularMean, validMean, weatherBounds, weatherChartRows, type WeatherRow } from '@/lib/weather-data';

describe('consulta meteorológica real', () => {
  it('ignora ausentes na média, preservando zero', () => { expect(validMean([0, 10, null])).toBe(5); expect(validMean([null])).toBeNull(); });
  it('usa direção circular entre 350 e 10 graus', () => { expect(circularMean([350, 10])).toBeCloseTo(0); expect(circularMean([90, 270])).toBeNull(); });
  it('consulta o dia local em UTC-3', () => { expect(weatherBounds('day', '2022-08-22')).toEqual({ start: '2022-08-22T03:00:00.000Z', end: '2022-08-23T03:00:00.000Z' }); });
  it('consulta mês, ano e todos sem limitar o histórico ao dia', () => {
    expect(weatherBounds('month', '2024-02-15')).toEqual({ start: '2024-02-01T03:00:00.000Z', end: '2024-03-01T03:00:00.000Z' });
    expect(weatherBounds('year', '2022-08-22').end).toBe('2023-01-01T03:00:00.000Z');
    expect(weatherBounds('all', '2022-08-22')).toEqual({ start: null, end: null });
  });
  it('mantém cada leitura de 15 minutos e interrompe lacunas', () => {
    const rows: WeatherRow[] = [0, 15, 60].map(minute => ({ station: 'EMA_SER_01', reading_at: new Date(Date.UTC(2022, 7, 22, 20, minute)).toISOString(), air_temp_avg: 20 + minute }));
    const chart = weatherChartRows(rows);
    expect(chart.filter(r => r['air_temp_avg'] != null)).toEqual(rows);
    expect(chart[2]?.['air_temp_avg']).toBeNull();
    expect(chart).toHaveLength(4);
  });
});
import { weatherBuckets } from '@/lib/weather-data';
describe('weatherBuckets', () => {
  it('mês mostra todos os dias', () => { expect(weatherBuckets('month', '2022-09-01', [], 2026)).toHaveLength(30); });
  it('ano mostra os 12 meses', () => { expect(weatherBuckets('year', '2022-01-01', [], 2026)).toHaveLength(12); });
  it('todos mostra cada ano desde 2022, vazio quando sem dados', () => {
    const r = weatherBuckets('all', '2022-01-01', [{ bucket: '2022-01-01', station: 'X', reading_at: '', air_temp_avg: 21 }], 2026);
    expect(r.map(x => x.x)).toEqual(['2022', '2023', '2024', '2025', '2026']);
    expect(r[0]?.['air_temp_avg']).toBe(21); expect(r[1]?.['air_temp_avg']).toBeUndefined();
  });
});

import { weekDates, isoWeek } from '@/components/DatePeriodSelector';
describe('semana', () => {
  it('vai de segunda a domingo', () => { expect(weekDates('2026-10-21')).toEqual(['2026-10-19','2026-10-20','2026-10-21','2026-10-22','2026-10-23','2026-10-24','2026-10-25']); });
  it('número ISO', () => { expect(isoWeek('2026-10-21')).toBe(43); });
  it('limites da semana em BRT', () => { expect(weatherBounds('week', '2026-10-25')).toEqual({ start: '2026-10-19T03:00:00.000Z', end: '2026-10-26T03:00:00.000Z' }); });
});
