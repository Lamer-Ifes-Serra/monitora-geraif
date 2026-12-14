import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { weatherBounds, validWeatherDate, localDate, type WeatherRow, type WeatherSummary } from '@/lib/weather-data';

export const getWeatherMetadata = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [first, last] = await Promise.all([
      context.supabase.from('weather_readings').select('reading_at,station').eq('frequency', '15m').order('reading_at').limit(1).maybeSingle(),
      context.supabase.from('weather_readings').select('reading_at,station').eq('frequency', '15m').order('reading_at', { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (first.error || last.error) throw new Error('Não foi possível consultar a estação meteorológica.');
    return { first: first.data?.reading_at ?? null, last: last.data?.reading_at ?? null, station: last.data?.station ?? null, defaultDate: last.data ? localDate(last.data.reading_at) : new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10) };
  });

export const getWeatherPeriod = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ granularity: z.enum(['day', 'week', 'month', 'year', 'all']), date: z.string().refine(validWeatherDate), station: z.string().min(1).max(100) }).parse(input))
  .handler(async ({ data, context }) => {
    const { start, end } = weatherBounds(data.granularity, data.date);
    const { data: summaryData, error: summaryError } = await context.supabase.rpc('weather_period_summary', { ...(start ? { p_start: start } : {}), ...(end ? { p_end: end } : {}), p_station: data.station });
    if (summaryError) throw new Error('Não foi possível consultar as médias meteorológicas.');
    const summary = summaryData as unknown as WeatherSummary;
    if (data.granularity !== 'day') {
      const { data: series, error } = await context.supabase.rpc('weather_period_series', { p_bucket: data.granularity === 'month' || data.granularity === 'week' ? 'day' : data.granularity === 'year' ? 'month' : 'year', ...(start ? { p_start: start } : {}), ...(end ? { p_end: end } : {}), p_station: data.station });
      if (error) throw new Error('Não foi possível consultar a série meteorológica.');
      return { summary, rows: [] as WeatherRow[], series: (series ?? []) as unknown as WeatherRow[] };
    }
    let query = context.supabase.from('weather_readings').select('*').eq('frequency', '15m').eq('station', data.station).order('reading_at');
    if (start) query = query.gte('reading_at', start);
    if (end) query = query.lt('reading_at', end);
    const { data: rows, error } = await query.limit(200);
    if (error) throw new Error('Não foi possível consultar as leituras meteorológicas.');
    return { summary, rows: (rows ?? []) as unknown as WeatherRow[], series: [] as WeatherRow[] };
  });

export type WeatherDailyQuality = { day: string; readings: number; daylight: number; h_pyra: number | null; h_net: number | null; v_pyra: number; v_net: number; v_temp: number; v_hum: number; v_wind: number; v_press: number; v_rain: number; v_spf: number; diff_mean: number | null; diff_pct: number | null };

export const getWeatherDailyQuality = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ granularity: z.enum(['day', 'week', 'month', 'year', 'all']), date: z.string().refine(validWeatherDate), station: z.string().min(1).max(100) }).parse(input))
  .handler(async ({ data, context }) => {
    const { start, end } = weatherBounds(data.granularity, data.date);
    const { data: rows, error } = await context.supabase.rpc('weather_daily_quality', { ...(start ? { p_start: start } : {}), ...(end ? { p_end: end } : {}), p_station: data.station }).limit(5000);
    if (error) throw new Error('Não foi possível consultar o resumo diário da estação.');
    return (rows ?? []).map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, k === 'day' ? v : v == null ? null : Number(v)]))) as unknown as WeatherDailyQuality[];
  });
