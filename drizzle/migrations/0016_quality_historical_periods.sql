CREATE OR REPLACE FUNCTION public.inverter_coverage_period(p_start timestamptz DEFAULT NULL, p_end timestamptz DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO public AS $$
WITH bounds AS (
 SELECT coalesce(p_start, date_trunc('day', min(reading_at) - interval '3 hours') + interval '3 hours') AS lo,
 coalesce(p_end, date_trunc('day', max(reading_at) - interval '3 hours') + interval '27 hours') AS hi FROM public.inverter_readings
), wx AS MATERIALIZED (
 SELECT DISTINCT to_timestamp(floor(extract(epoch FROM reading_at)/900)*900) AS slot FROM public.weather_readings, bounds
 WHERE frequency='15m' AND station='EMA_SER_01' AND reading_at>=lo AND reading_at<hi AND (ghi_pyra_avg>50 OR ghi_net_avg>50)
), expected AS (
 SELECT CASE WHEN (SELECT count(*) FROM wx)>0 THEN (SELECT count(*) FROM wx)
 ELSE greatest(0, extract(epoch FROM (hi-lo))/900)::bigint END AS n FROM bounds
), ac AS MATERIALIZED (
 SELECT inverter_id, count(DISTINCT to_timestamp(floor(extract(epoch FROM reading_at)/900)*900)) AS n
 FROM public.inverter_readings, bounds WHERE reading_at>=lo AND reading_at<hi
 AND (NOT EXISTS(SELECT 1 FROM wx) OR to_timestamp(floor(extract(epoch FROM reading_at)/900)*900) IN (SELECT slot FROM wx)) GROUP BY inverter_id
), dc AS MATERIALIZED (
 SELECT r.* FROM public.inverter_dc_readings r, bounds WHERE channel_type='string' AND reading_at>=lo AND reading_at<hi
), ds AS (
 SELECT inverter_id, channel, count(current_a) AS samples, avg(current_a) AS mean,
 count(DISTINCT to_timestamp(floor(extract(epoch FROM reading_at)/900)*900)) FILTER (WHERE current_a IS NOT NULL AND
 (NOT EXISTS(SELECT 1 FROM wx) OR to_timestamp(floor(extract(epoch FROM reading_at)/900)*900) IN (SELECT slot FROM wx))) AS slots
 FROM dc GROUP BY inverter_id,channel
), latest AS (
 SELECT DISTINCT ON (inverter_id,channel) inverter_id,channel,reading_at,current_a,voltage_v,power_kw FROM dc ORDER BY inverter_id,channel,reading_at DESC
), inv AS (SELECT unnest(ARRAY['INV01','INV02','INV03','INV04']) AS code)
SELECT CASE WHEN auth.uid() IS NULL THEN '[]'::jsonb ELSE coalesce(jsonb_agg(jsonb_build_object(
 'inverterId',code,'acReceived',coalesce(ac.n,0),'acExpected',coalesce(expected.n,0),'strings',
 (SELECT jsonb_agg(jsonb_build_object('channel',ch,'hasData',coalesce(ds.samples,0)>0,'meanCurrent',ds.mean,'slots',coalesce(ds.slots,0),
 'lastReading',latest.reading_at,'current',latest.current_a,'voltage',latest.voltage_v,'power',latest.power_kw) ORDER BY ch)
 FROM generate_series(1,12) ch LEFT JOIN ds ON ds.inverter_id=code AND ds.channel=ch LEFT JOIN latest ON latest.inverter_id=code AND latest.channel=ch)
) ORDER BY code),'[]'::jsonb) END FROM inv CROSS JOIN expected LEFT JOIN ac ON ac.inverter_id=code;
$$;
REVOKE ALL ON FUNCTION public.inverter_coverage_period(timestamptz,timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.inverter_coverage_period(timestamptz,timestamptz) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.quality_source_counts(p_start timestamptz DEFAULT NULL, p_end timestamptz DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO public AS $$
WITH w AS (SELECT count(*) AS n,min(reading_at) AS first,max(reading_at) AS last FROM public.weather_readings WHERE frequency='15m' AND (p_start IS NULL OR reading_at>=p_start) AND (p_end IS NULL OR reading_at<p_end)),
a AS (SELECT count(*) AS n,min(reading_at) AS first,max(reading_at) AS last FROM public.inverter_readings WHERE (p_start IS NULL OR reading_at>=p_start) AND (p_end IS NULL OR reading_at<p_end)),
d AS (SELECT count(*) AS n,min(reading_at) AS first,max(reading_at) AS last FROM public.inverter_dc_readings WHERE (p_start IS NULL OR reading_at>=p_start) AND (p_end IS NULL OR reading_at<p_end)),
e AS (SELECT count(*) AS n,min(day) AS first,max(day) AS last FROM public.inverter_daily WHERE (p_start IS NULL OR day>=(p_start-interval '3 hours')::date) AND (p_end IS NULL OR day<(p_end-interval '3 hours')::date))
SELECT CASE WHEN auth.uid() IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('weather',w.n,'ac',a.n,'dc',d.n,'daily',e.n,'weatherFirst',w.first,'weatherLast',w.last,'invFirst',a.first,'invLast',a.last,'dcFirst',d.first,'dcLast',d.last,'dailyFirst',e.first,'dailyLast',e.last) END FROM w,a,d,e;
$$;
REVOKE ALL ON FUNCTION public.quality_source_counts(timestamptz,timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.quality_source_counts(timestamptz,timestamptz) TO authenticated, service_role;