CREATE OR REPLACE FUNCTION public.inverter_dc_elec_daily(p_from timestamptz, p_to timestamptz)
RETURNS TABLE(day date, inverter_id text, energy double precision, op_blocks integer, in_range integer, v_avg double precision, v_min double precision, v_max double precision, i_avg double precision, i_max double precision, h_ghi double precision)
LANGUAGE sql STABLE SET search_path TO 'public'
AS $$
  WITH r AS (
    SELECT inverter_id::text AS inv, channel, to_timestamp(floor(extract(epoch FROM reading_at) / 900) * 900) AS slot,
      avg(power_kw)::float8 AS p, avg(current_a)::float8 AS i, avg(voltage_v) FILTER (WHERE voltage_v > 0)::float8 AS v
    FROM inverter_dc_readings WHERE channel_type = 'mppt' AND reading_at >= p_from AND reading_at < p_to
    GROUP BY 1, 2, 3
  ), s AS (
    SELECT inv, slot, (slot AT TIME ZONE 'America/Sao_Paulo')::date AS day, sum(p) AS p, sum(i) AS i, avg(v) AS v FROM r GROUP BY 1, 2
  ), w AS (
    SELECT (reading_at AT TIME ZONE 'America/Sao_Paulo')::date AS day, sum(coalesce(ghi_pyra_avg, ghi_net_avg))::float8 * 0.25 / 1000 AS h
    FROM weather_readings WHERE reading_at >= p_from AND reading_at < p_to GROUP BY 1
  )
  SELECT s.day, s.inv,
    coalesce(sum(s.p) FILTER (WHERE s.p > 0), 0) * 0.25,
    count(*) FILTER (WHERE s.p > 0.2 AND s.v IS NOT NULL)::int,
    count(*) FILTER (WHERE s.p > 0.2 AND s.v BETWEEN 200 AND 850)::int,
    avg(s.v) FILTER (WHERE s.p > 0.2), min(s.v) FILTER (WHERE s.p > 0.2), max(s.v) FILTER (WHERE s.p > 0.2),
    avg(s.i) FILTER (WHERE s.p > 0.2), max(s.i),
    max(w.h)
  FROM s LEFT JOIN w ON w.day = s.day
  GROUP BY s.day, s.inv ORDER BY s.day, s.inv
$$;
GRANT EXECUTE ON FUNCTION public.inverter_dc_elec_daily(timestamptz, timestamptz) TO authenticated;