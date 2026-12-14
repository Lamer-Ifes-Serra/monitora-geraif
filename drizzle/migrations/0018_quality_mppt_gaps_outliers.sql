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
 SELECT r.* FROM public.inverter_readings r, bounds WHERE reading_at>=lo AND reading_at<hi
 AND (NOT EXISTS(SELECT 1 FROM wx) OR to_timestamp(floor(extract(epoch FROM reading_at)/900)*900) IN (SELECT slot FROM wx))
), ac AS (
 SELECT inverter_id, count(DISTINCT to_timestamp(floor(extract(epoch FROM reading_at)/900)*900)) AS n,
 jsonb_build_object('total',count(*),'power',count(active_power_kw),'ia',count(current_a),'ib',count(current_b),'ic',count(current_c),
 'temp',count(internal_temp),'reactive',count(reactive_kvar),'insulation',count(insulation_kohm),'leakage',count(leakage_a)) AS vars
 FROM acr GROUP BY inverter_id
), dc AS MATERIALIZED (
 SELECT r.* FROM public.inverter_dc_readings r, bounds WHERE reading_at>=lo AND reading_at<hi
), ds AS (
 SELECT inverter_id, channel_type, channel, count(current_a) AS samples, avg(current_a) AS mean,
 count(DISTINCT to_timestamp(floor(extract(epoch FROM reading_at)/900)*900)) FILTER (WHERE current_a IS NOT NULL AND
 (NOT EXISTS(SELECT 1 FROM wx) OR to_timestamp(floor(extract(epoch FROM reading_at)/900)*900) IN (SELECT slot FROM wx))) AS slots
 FROM dc GROUP BY inverter_id,channel_type,channel
), latest AS (
 SELECT DISTINCT ON (inverter_id,channel_type,channel) inverter_id,channel_type,channel,reading_at,current_a,voltage_v,power_kw FROM dc ORDER BY inverter_id,channel_type,channel,reading_at DESC
), inv AS (SELECT unnest(ARRAY['INV01','INV02','INV03','INV04']) AS code)
SELECT CASE WHEN auth.uid() IS NULL THEN '[]'::jsonb ELSE coalesce(jsonb_agg(jsonb_build_object(
 'inverterId',code,'acReceived',coalesce(ac.n,0),'acExpected',coalesce(expected.n,0),
 'acVars',coalesce(ac.vars,'{"total":0,"power":0,"ia":0,"ib":0,"ic":0,"temp":0,"reactive":0,"insulation":0,"leakage":0}'::jsonb),
 'strings',(SELECT jsonb_agg(jsonb_build_object('channel',ch,'hasData',coalesce(ds.samples,0)>0,'meanCurrent',ds.mean,'slots',coalesce(ds.slots,0),
 'lastReading',latest.reading_at,'current',latest.current_a,'voltage',latest.voltage_v,'power',latest.power_kw) ORDER BY ch)
 FROM generate_series(1,12) ch LEFT JOIN ds ON ds.inverter_id=code AND ds.channel_type='string' AND ds.channel=ch
 LEFT JOIN latest ON latest.inverter_id=code AND latest.channel_type='string' AND latest.channel=ch),
 'mppts',(SELECT jsonb_agg(jsonb_build_object('channel',ch,'hasData',coalesce(ds.samples,0)>0,'meanCurrent',ds.mean,'slots',coalesce(ds.slots,0),
 'lastReading',latest.reading_at,'current',latest.current_a,'voltage',latest.voltage_v,'power',latest.power_kw) ORDER BY ch)
 FROM generate_series(1,4) ch LEFT JOIN ds ON ds.inverter_id=code AND ds.channel_type='mppt' AND ds.channel=ch
 LEFT JOIN latest ON latest.inverter_id=code AND latest.channel_type='mppt' AND latest.channel=ch)
) ORDER BY code),'[]'::jsonb) END FROM inv CROSS JOIN expected LEFT JOIN ac ON ac.inverter_id=code;
$$;

CREATE OR REPLACE FUNCTION public.quality_gaps_outliers(p_start timestamptz DEFAULT NULL, p_end timestamptz DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO public AS $$
WITH w AS MATERIALIZED (
 SELECT reading_at, to_timestamp(floor(extract(epoch FROM reading_at)/900)*900) AS slot, ghi_pyra_avg, ghi_net_avg, air_temp_avg, humidity_avg
 FROM public.weather_readings WHERE frequency='15m' AND station='EMA_SER_01'
 AND (p_start IS NULL OR reading_at>=p_start) AND (p_end IS NULL OR reading_at<p_end)
), wb AS (
 SELECT coalesce(p_start, min(slot)) AS lo, least(coalesce(p_end, max(slot)+interval '15 min'), max(slot)+interval '15 min') AS hi FROM w
), wmiss AS (
 SELECT s FROM wb, generate_series(lo, hi - interval '15 min', interval '15 min') s WHERE lo IS NOT NULL AND NOT EXISTS (SELECT 1 FROM w WHERE w.slot=s)
), wruns AS (
 SELECT 'Estação meteorológica'::text AS source, min(s) AS start_at, max(s)+interval '15 min' AS end_at, count(*) AS blocks
 FROM (SELECT s, s - (row_number() OVER (ORDER BY s))*interval '15 min' AS g FROM wmiss) x GROUP BY g
), sun AS MATERIALIZED (
 SELECT DISTINCT slot, dense_rank() OVER (ORDER BY slot) AS idx FROM w WHERE ghi_pyra_avg>50 OR ghi_net_avg>50
), acs AS MATERIALIZED (
 SELECT DISTINCT inverter_id, to_timestamp(floor(extract(epoch FROM reading_at)/900)*900) AS slot FROM public.inverter_readings
 WHERE (p_start IS NULL OR reading_at>=p_start) AND (p_end IS NULL OR reading_at<p_end)
), inv AS (SELECT unnest(ARRAY['INV01','INV02','INV03','INV04']) AS code),
ibounds AS (SELECT min(slot) AS lo, max(slot) AS hi FROM acs),
imiss AS (
 SELECT code, sun.slot, sun.idx FROM inv CROSS JOIN sun, ibounds
 WHERE sun.slot>=ibounds.lo AND sun.slot<=ibounds.hi AND NOT EXISTS (SELECT 1 FROM acs WHERE acs.inverter_id=code AND acs.slot=sun.slot)
), iruns AS (
 SELECT code AS source, min(slot) AS start_at, max(slot)+interval '15 min' AS end_at, count(*) AS blocks
 FROM (SELECT code, slot, idx - row_number() OVER (PARTITION BY code ORDER BY idx) AS g FROM imiss) x GROUP BY code, g
), runs AS (SELECT * FROM wruns UNION ALL SELECT * FROM iruns),
wo AS (
 SELECT reading_at, ghi_pyra_avg, ghi_net_avg, air_temp_avg, humidity_avg,
 ghi_pyra_avg = lag(ghi_pyra_avg,1) OVER o AND ghi_pyra_avg = lag(ghi_pyra_avg,2) OVER o AND ghi_pyra_avg = lag(ghi_pyra_avg,3) OVER o AS frozen
 FROM w WINDOW o AS (ORDER BY reading_at)
), ao AS (
 SELECT inverter_id, reading_at, active_power_kw, internal_temp,
 active_power_kw = lag(active_power_kw,1) OVER o AND active_power_kw = lag(active_power_kw,2) OVER o AND active_power_kw = lag(active_power_kw,3) OVER o
 AND active_power_kw = lag(active_power_kw,4) OVER o AND active_power_kw = lag(active_power_kw,5) OVER o AS frozen
 FROM public.inverter_readings WHERE (p_start IS NULL OR reading_at>=p_start) AND (p_end IS NULL OR reading_at<p_end)
 WINDOW o AS (PARTITION BY inverter_id ORDER BY reading_at)
), d AS (
 SELECT inverter_id, reading_at, channel_type, channel, voltage_v, current_a FROM public.inverter_dc_readings
 WHERE (p_start IS NULL OR reading_at>=p_start) AND (p_end IS NULL OR reading_at<p_end)
 AND (voltage_v>1100 OR voltage_v<0 OR (channel_type='string' AND (current_a>20 OR current_a<-0.5)))
), o AS (
 SELECT 'Estação meteorológica' AS source, 'GHI acima de 1500 W/m²' AS rule, count(*) AS n, max(reading_at) AS last FROM wo WHERE ghi_pyra_avg>1500 OR ghi_net_avg>1500
 UNION ALL SELECT 'Estação meteorológica','Temperatura ambiente fora de −5 a 50 °C',count(*),max(reading_at) FROM wo WHERE air_temp_avg<-5 OR air_temp_avg>50
 UNION ALL SELECT 'Estação meteorológica','Umidade fora de 0 a 100%',count(*),max(reading_at) FROM wo WHERE humidity_avg<0 OR humidity_avg>100
 UNION ALL SELECT 'Estação meteorológica','GHI LPPYRA02 congelado (4 blocos iguais com sol)',count(*),max(reading_at) FROM wo WHERE frozen AND ghi_pyra_avg>50
 UNION ALL SELECT inverter_id,'Potência AC negativa',count(*),max(reading_at) FROM ao WHERE active_power_kw<-0.5 GROUP BY inverter_id
 UNION ALL SELECT inverter_id,'Temperatura interna fora de −5 a 85 °C',count(*),max(reading_at) FROM ao WHERE internal_temp<-5 OR internal_temp>85 GROUP BY inverter_id
 UNION ALL SELECT inverter_id,'Potência AC congelada (6 leituras iguais)',count(*),max(reading_at) FROM ao WHERE frozen AND active_power_kw>0.5 GROUP BY inverter_id
 UNION ALL SELECT inverter_id,'Tensão DC fora de 0 a 1100 V',count(*),max(reading_at) FROM d WHERE voltage_v>1100 OR voltage_v<0 GROUP BY inverter_id
 UNION ALL SELECT inverter_id,'Corrente de string fora de 0 a 20 A',count(*),max(reading_at) FROM d WHERE channel_type='string' AND (current_a>20 OR current_a<-0.5) GROUP BY inverter_id
)
SELECT CASE WHEN auth.uid() IS NULL THEN '{}'::jsonb ELSE jsonb_build_object(
 'gapCount',(SELECT count(*) FROM runs),
 'gapBlocks',(SELECT coalesce(sum(blocks),0) FROM runs),
 'gaps',(SELECT coalesce(jsonb_agg(jsonb_build_object('source',source,'start',start_at,'end',end_at,'blocks',blocks) ORDER BY blocks DESC, start_at),'[]'::jsonb)
  FROM (SELECT * FROM runs ORDER BY blocks DESC, start_at LIMIT 12) t),
 'outliers',(SELECT coalesce(jsonb_agg(jsonb_build_object('source',source,'rule',rule,'count',n,'last',last) ORDER BY n DESC),'[]'::jsonb) FROM o WHERE n>0)
) END;
$$;
REVOKE ALL ON FUNCTION public.quality_gaps_outliers(timestamptz,timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.quality_gaps_outliers(timestamptz,timestamptz) TO authenticated, service_role;