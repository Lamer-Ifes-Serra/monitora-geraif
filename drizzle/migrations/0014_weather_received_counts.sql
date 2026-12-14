CREATE OR REPLACE FUNCTION public.weather_period_summary(p_start timestamptz DEFAULT NULL, p_end timestamptz DEFAULT NULL, p_station text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path TO public AS $function$
DECLARE parts text[] := '{}'; c text; f text; result jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('count', 0, 'first', null, 'last', null, 'stats', '{}'::jsonb, 'deltaTemp', null, 'sensorMae', null, 'sensorPairs', 0);
  END IF;
  FOR c IN SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'weather_readings' AND data_type = 'numeric' ORDER BY ordinal_position LOOP
    IF c LIKE 'ghi_pyra%' THEN f := 'ghi_pyra_avg > 5';
    ELSIF c LIKE 'ghi_net%' THEN f := 'ghi_net_avg > 5';
    ELSIF c LIKE 'reflected%' OR c LIKE 'ir\_%' OR c LIKE 'spf%' THEN f := 'coalesce(ghi_pyra_avg, ghi_net_avg) > 5';
    ELSE f := 'true'; END IF;
    IF c = 'wind_dir_avg' THEN
      parts := parts || format($f$jsonb_build_object(%1$L, jsonb_build_object('mean', case when count(%1$I) = 0 or sqrt(power(avg(sin(radians(%1$I))),2) + power(avg(cos(radians(%1$I))),2)) < 0.000001 then null else mod(degrees(atan2(avg(sin(radians(%1$I))), avg(cos(radians(%1$I)))))::numeric + 360, 360) end, 'min', min(%1$I), 'max', max(%1$I), 'received', count(%1$I), 'valid', count(%1$I), 'sum', sum(%1$I)))$f$, c);
    ELSE
      parts := parts || format($f$jsonb_build_object(%1$L, jsonb_build_object('mean', avg(%1$I) filter (where %2$s), 'min', min(%1$I) filter (where %2$s), 'max', max(%1$I) filter (where %2$s), 'received', count(%1$I), 'valid', count(%1$I) filter (where %2$s), 'sum', sum(%1$I) filter (where %2$s)))$f$, c, f);
    END IF;
  END LOOP;
  EXECUTE format($q$select jsonb_build_object('count', count(*), 'first', min(reading_at), 'last', max(reading_at),
    'stats', jsonb_strip_nulls(%s), 'deltaTemp', avg(ntc_temp_avg - air_temp_avg),
    'sensorMae', avg(abs(ghi_pyra_avg - ghi_net_avg)),
    'sensorPairs', count(*) filter (where ghi_pyra_avg is not null and ghi_net_avg is not null))
    from public.weather_readings where frequency = '15m' and ($1::timestamptz is null or reading_at >= $1) and ($2::timestamptz is null or reading_at < $2) and ($3::text is null or station = $3)$q$, array_to_string(parts, ' || ')) INTO result USING p_start, p_end, p_station;
  RETURN result;
END $function$;