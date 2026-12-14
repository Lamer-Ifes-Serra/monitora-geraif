CREATE OR REPLACE FUNCTION public.weather_period_summary(p_start timestamptz DEFAULT NULL, p_end timestamptz DEFAULT NULL, p_station text DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
WITH selected AS MATERIALIZED (
 SELECT * FROM public.weather_readings WHERE auth.uid() IS NOT NULL AND frequency = '15m'
 AND (p_start IS NULL OR reading_at >= p_start) AND (p_end IS NULL OR reading_at < p_end) AND (p_station IS NULL OR station = p_station)
), numeric_values AS (
 SELECT e.key, (e.value #>> '{}')::numeric AS value FROM selected s CROSS JOIN LATERAL jsonb_each(to_jsonb(s)) e WHERE jsonb_typeof(e.value) = 'number'
), aggregates AS (
 SELECT key, avg(value) AS mean, min(value) AS minimum, max(value) AS maximum, count(*) AS valid, sum(value) AS total,
 avg(sin(radians(value))) AS sin_mean, avg(cos(radians(value))) AS cos_mean FROM numeric_values GROUP BY key
), stats AS (
 SELECT key, jsonb_build_object('mean', CASE WHEN key = 'wind_dir_avg' THEN CASE WHEN sqrt(sin_mean*sin_mean + cos_mean*cos_mean) < 0.000001 THEN NULL ELSE mod(degrees(atan2(sin_mean, cos_mean))::numeric + 360, 360) END ELSE mean END, 'min', minimum, 'max', maximum, 'valid', valid, 'sum', total) AS stat FROM aggregates
), paired AS (
 SELECT avg(ntc_temp_avg - air_temp_avg) FILTER (WHERE ntc_temp_avg IS NOT NULL AND air_temp_avg IS NOT NULL) AS delta_temp,
 avg(abs(ghi_pyra_avg - ghi_net_avg)) FILTER (WHERE ghi_pyra_avg IS NOT NULL AND ghi_net_avg IS NOT NULL) AS sensor_mae,
 count(*) FILTER (WHERE ghi_pyra_avg IS NOT NULL AND ghi_net_avg IS NOT NULL) AS sensor_pairs FROM selected
)
SELECT jsonb_build_object('count', (SELECT count(*) FROM selected), 'first', (SELECT min(reading_at) FROM selected), 'last', (SELECT max(reading_at) FROM selected), 'stats', COALESCE((SELECT jsonb_object_agg(key, stat) FROM stats), '{}'::jsonb), 'deltaTemp', (SELECT delta_temp FROM paired), 'sensorMae', (SELECT sensor_mae FROM paired), 'sensorPairs', (SELECT sensor_pairs FROM paired));
$$;
REVOKE ALL ON FUNCTION public.weather_period_summary(timestamptz,timestamptz,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.weather_period_summary(timestamptz,timestamptz,text) TO authenticated, service_role;
CREATE INDEX IF NOT EXISTS weather_readings_reading_at_idx ON public.weather_readings(reading_at);