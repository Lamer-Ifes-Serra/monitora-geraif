CREATE OR REPLACE FUNCTION public.inverter_dc_period(p_inverter text, p_from timestamptz, p_to timestamptz)
RETURNS TABLE(channel_type text, channel int, energy double precision, mean_current double precision, samples bigint, days bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH raw AS (
    SELECT r.channel_type::text AS ct, r.channel::int AS ch,
      to_timestamp(floor(extract(epoch FROM r.reading_at) / 900) * 900) AS slot,
      r.power_kw::float8 AS p, r.current_a::float8 AS i, r.reading_at
    FROM inverter_dc_readings r
    WHERE r.inverter_id = p_inverter AND r.reading_at >= p_from AND r.reading_at < p_to
  ), s AS (
    SELECT ct, ch, slot, round(avg(p)::numeric, 2)::float8 AS p, round(avg(i)::numeric, 2)::float8 AS i FROM raw GROUP BY ct, ch, slot
  ), d AS (SELECT count(DISTINCT ((reading_at AT TIME ZONE 'America/Sao_Paulo')::date)) AS n FROM raw)
  SELECT ct, ch, coalesce(sum(p) FILTER (WHERE p > 0), 0) * 0.25, avg(i) FILTER (WHERE i > 0.1), count(*), (SELECT n FROM d)
  FROM s GROUP BY ct, ch ORDER BY ct, ch
$$;
CREATE OR REPLACE FUNCTION public.inverter_ac_period(p_from timestamptz, p_to timestamptz)
RETURNS TABLE(inverter_id text, peak double precision, temp_avg double precision, temp_max double precision)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH s AS (
    SELECT r.inverter_id::text AS inv, to_timestamp(floor(extract(epoch FROM r.reading_at) / 900) * 900) AS slot,
      round(avg(r.active_power_kw)::numeric, 2)::float8 AS p, round(avg(r.internal_temp)::numeric, 2)::float8 AS t
    FROM inverter_readings r WHERE r.reading_at >= p_from AND r.reading_at < p_to GROUP BY 1, 2
  )
  SELECT inv, max(p), avg(t) FILTER (WHERE t > 0), max(t) FILTER (WHERE t > 0) FROM s GROUP BY inv
$$;
GRANT EXECUTE ON FUNCTION public.inverter_dc_period(text, timestamptz, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.inverter_ac_period(timestamptz, timestamptz) TO authenticated;