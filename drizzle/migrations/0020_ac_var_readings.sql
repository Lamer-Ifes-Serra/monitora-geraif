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
), acr AS MATERIALIZED (
 SELECT r.*, to_timestamp(floor(extract(epoch FROM r.reading_at)/900)*900) AS slot FROM public.inverter_readings r, bounds
 WHERE reading_at>=lo AND reading_at<hi
 AND (NOT EXISTS(SELECT 1 FROM wx) OR to_timestamp(floor(extract(epoch FROM reading_at)/900)*900) IN (SELECT slot FROM wx))
), acv AS (
 SELECT r.inverter_id, v.key, count(v.val) AS got, avg(v.val) AS mean, min(v.val) AS mn, max(v.val) AS mx,
 max(r.reading_at) FILTER (WHERE v.val IS NOT NULL) AS last
 FROM acr r CROSS JOIN LATERAL (VALUES
  ('power', r.active_power_kw), ('ia', r.current_a), ('ib', r.current_b), ('ic', r.current_c),
  ('temp', r.internal_temp), ('reactive', r.reactive_kvar), ('insulation', r.insulation_kohm), ('leakage', r.leakage_a)
 ) AS v(key, val)
 GROUP BY r.inverter_id, v.key
), acvars AS (
 SELECT inverter_id, jsonb_object_agg(key, jsonb_build_object('got',got,'mean',mean,'min',mn,'max',mx,'last',last)) AS vars
 FROM acv GROUP BY inverter_id
), ac AS (
 SELECT inverter_id, count(DISTINCT slot) AS n, count(*) AS total FROM acr GROUP BY inverter_id
), dc AS MATERIALIZED (
 SELECT r.* FROM public.inverter_dc_readings r, bounds WHERE reading_at>=lo AND reading_at<hi
), ds AS (
 SELECT inverter_id, channel_type, channel, count(current_a) AS samples, max(current_a) AS mx, avg(current_a) AS mean,
 count(DISTINCT to_timestamp(floor(extract(epoch FROM reading_at)/900)*900)) FILTER (WHERE current_a IS NOT NULL AND
 (NOT EXISTS(SELECT 1 FROM wx) OR to_timestamp(floor(extract(epoch FROM reading_at)/900)*900) IN (SELECT slot FROM wx))) AS slots
 FROM dc GROUP BY inverter_id,channel_type,channel
), latest AS (
 SELECT DISTINCT ON (inverter_id,channel_type,channel) inverter_id,channel_type,channel,reading_at,current_a,voltage_v,power_kw FROM dc ORDER BY inverter_id,channel_type,channel,reading_at DESC
), inv AS (SELECT unnest(ARRAY['INV01','INV02','INV03','INV04']) AS code)
SELECT CASE WHEN auth.uid() IS NULL THEN '[]'::jsonb ELSE coalesce(jsonb_agg(jsonb_build_object(
 'inverterId',code,'acReceived',coalesce(ac.n,0),'acExpected',coalesce(expected.n,0),
 'acVars',coalesce(acvars.vars,'{}'::jsonb) || jsonb_build_object('total',coalesce(ac.total,0)),
 'strings',(SELECT jsonb_agg(jsonb_build_object('channel',ch,'hasData',coalesce(ds.mx,0)>0.1,'meanCurrent',ds.mean,'slots',CASE WHEN coalesce(ds.mx,0)>0.1 THEN coalesce(ds.slots,0) ELSE 0 END,
 'lastReading',latest.reading_at,'current',latest.current_a,'voltage',latest.voltage_v,'power',latest.power_kw) ORDER BY ch)
 FROM generate_series(1,12) ch LEFT JOIN ds ON ds.inverter_id=code AND ds.channel_type='string' AND ds.channel=ch
 LEFT JOIN latest ON latest.inverter_id=code AND latest.channel_type='string' AND latest.channel=ch),
 'mppts',(SELECT jsonb_agg(jsonb_build_object('channel',ch,'hasData',coalesce(ds.mx,0)>0.1,'meanCurrent',ds.mean,'slots',CASE WHEN coalesce(ds.mx,0)>0.1 THEN coalesce(ds.slots,0) ELSE 0 END,
 'lastReading',latest.reading_at,'current',latest.current_a,'voltage',latest.voltage_v,'power',latest.power_kw) ORDER BY ch)
 FROM generate_series(1,4) ch LEFT JOIN ds ON ds.inverter_id=code AND ds.channel_type='mppt' AND ds.channel=ch
 LEFT JOIN latest ON latest.inverter_id=code AND latest.channel_type='mppt' AND latest.channel=ch)
) ORDER BY code),'[]'::jsonb) END FROM inv CROSS JOIN expected LEFT JOIN ac ON ac.inverter_id=code LEFT JOIN acvars ON acvars.inverter_id=code;
$$;