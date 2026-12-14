CREATE OR REPLACE FUNCTION public.weather_daily_quality(p_start timestamptz DEFAULT NULL, p_end timestamptz DEFAULT NULL, p_station text DEFAULT NULL)
RETURNS TABLE(day date, readings bigint, daylight bigint, h_pyra numeric, h_net numeric, v_pyra bigint, v_net bigint, v_temp bigint, v_hum bigint, v_wind bigint, v_press bigint, v_rain bigint, v_spf bigint, diff_mean numeric, diff_pct numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO public AS $function$
  SELECT (reading_at - interval '3 hours')::date, count(*),
    count(*) FILTER (WHERE coalesce(ghi_pyra_avg, ghi_net_avg) > 5),
    sum(greatest(ghi_pyra_avg,0)) * 0.25 / 1000, sum(greatest(ghi_net_avg,0)) * 0.25 / 1000,
    count(ghi_pyra_avg), count(ghi_net_avg), count(air_temp_avg), count(humidity_avg), count(wind_speed_avg), count(pressure_avg), count(precipitation),
    count(spf_avg),
    avg(abs(ghi_pyra_avg - ghi_net_avg)) FILTER (WHERE ghi_pyra_avg > 50 AND ghi_net_avg > 50),
    avg(100 * (ghi_net_avg - ghi_pyra_avg) / ghi_pyra_avg) FILTER (WHERE ghi_pyra_avg > 50 AND ghi_net_avg > 50)
  FROM public.weather_readings
  WHERE frequency = '15m' AND auth.uid() IS NOT NULL
    AND (p_station IS NULL OR station = p_station)
    AND (p_start IS NULL OR reading_at >= p_start) AND (p_end IS NULL OR reading_at < p_end)
  GROUP BY 1 ORDER BY 1;
$function$;