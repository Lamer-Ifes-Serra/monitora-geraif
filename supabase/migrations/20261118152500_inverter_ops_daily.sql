CREATE OR REPLACE FUNCTION public.inverter_ops_daily(p_from timestamp with time zone, p_to timestamp with time zone)
 RETURNS TABLE(day date, inverter_id text, sun_blocks integer, on_blocks integer, temp_max double precision, t_lt45 integer, t_45_55 integer, t_55_60 integer, t_gt60 integer)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  WITH s AS (
    SELECT r.inverter_id::text AS inv, to_timestamp(floor(extract(epoch FROM r.reading_at) / 900) * 900) AS slot,
      avg(r.active_power_kw) AS p, avg(r.internal_temp) FILTER (WHERE r.internal_temp > 0) AS t
    FROM inverter_readings r WHERE r.reading_at >= p_from AND r.reading_at < p_to GROUP BY 1, 2
  ), w AS (
    SELECT to_timestamp(floor(extract(epoch FROM reading_at) / 900) * 900) AS slot
    FROM weather_readings WHERE reading_at >= p_from AND reading_at < p_to
    GROUP BY 1 HAVING avg(coalesce(ghi_pyra_avg, ghi_net_avg)) > 50
  ), d AS (SELECT DISTINCT (s.slot AT TIME ZONE 'America/Sao_Paulo')::date AS day FROM s)
  SELECT d.day, i.inv,
    (SELECT count(*) FROM w WHERE (w.slot AT TIME ZONE 'America/Sao_Paulo')::date = d.day)::int,
    count(s.slot) FILTER (WHERE s.p > 0 AND w.slot IS NOT NULL)::int,
    max(s.t),
    count(*) FILTER (WHERE s.p > 0 AND s.t < 45)::int,
    count(*) FILTER (WHERE s.p > 0 AND s.t >= 45 AND s.t < 55)::int,
    count(*) FILTER (WHERE s.p > 0 AND s.t >= 55 AND s.t < 60)::int,
    count(*) FILTER (WHERE s.p > 0 AND s.t >= 60)::int
  FROM d CROSS JOIN (SELECT DISTINCT inv FROM s) i
  LEFT JOIN s ON s.inv = i.inv AND (s.slot AT TIME ZONE 'America/Sao_Paulo')::date = d.day
  LEFT JOIN w ON w.slot = s.slot
  GROUP BY d.day, i.inv ORDER BY d.day, i.inv
$function$
;
GRANT EXECUTE ON FUNCTION public.inverter_ops_daily(timestamptz, timestamptz) TO authenticated;
