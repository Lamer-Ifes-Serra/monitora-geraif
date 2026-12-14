DROP FUNCTION IF EXISTS public.weather_daily_quality(timestamptz, timestamptz, text);
CREATE FUNCTION public.weather_daily_quality(p_start timestamptz DEFAULT NULL, p_end timestamptz DEFAULT NULL, p_station text DEFAULT NULL)
RETURNS TABLE(day date, readings bigint, daylight bigint, h_pyra numeric, h_net numeric, v_pyra bigint, v_net bigint, v_temp bigint, v_hum bigint, v_wind bigint, v_press bigint, v_rain bigint, v_spf bigint, diff_mean numeric, diff_pct numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  select (reading_at - interval '3 hours')::date, count(*),
    count(*) filter (where coalesce(ghi_pyra_avg, ghi_net_avg) > 5),
    sum(greatest(ghi_pyra_avg,0)) * 0.25 / 1000, sum(greatest(ghi_net_avg,0)) * 0.25 / 1000,
    count(ghi_pyra_avg), count(ghi_net_avg), count(air_temp_avg), count(humidity_avg), count(wind_speed_avg), count(pressure_avg), count(precipitation),
    count(spf_avg) filter (where coalesce(ghi_pyra_avg, ghi_net_avg) > 5),
    avg(abs(ghi_pyra_avg - ghi_net_avg)) filter (where ghi_pyra_avg > 50 and ghi_net_avg > 50),
    avg(100 * (ghi_net_avg - ghi_pyra_avg) / ghi_pyra_avg) filter (where ghi_pyra_avg > 50 and ghi_net_avg > 50)
  from public.weather_readings
  where frequency = '15m' and auth.uid() is not null
    and (p_station is null or station = p_station)
    and (p_start is null or reading_at >= p_start) and (p_end is null or reading_at < p_end)
  group by 1 order by 1;
$$;
GRANT EXECUTE ON FUNCTION public.weather_daily_quality(timestamptz, timestamptz, text) TO authenticated;