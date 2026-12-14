CREATE OR REPLACE FUNCTION public.weather_period_summary(p_start timestamp with time zone DEFAULT NULL::timestamp with time zone, p_end timestamp with time zone DEFAULT NULL::timestamp with time zone, p_station text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare parts text[] := '{}'; c text; f text; result jsonb;
begin
  if auth.uid() is null then
    return jsonb_build_object('count', 0, 'first', null, 'last', null, 'stats', '{}'::jsonb, 'deltaTemp', null, 'sensorMae', null, 'sensorPairs', 0);
  end if;
  for c in select column_name from information_schema.columns where table_schema = 'public' and table_name = 'weather_readings' and data_type = 'numeric' order by ordinal_position loop
    if c like 'ghi_pyra%' then f := 'ghi_pyra_avg > 5';
    elsif c like 'ghi_net%' then f := 'ghi_net_avg > 5';
    else f := 'true'; end if;
    if c = 'wind_dir_avg' then
      parts := parts || format($f$jsonb_build_object(%1$L, jsonb_build_object('mean', case when count(%1$I) = 0 or sqrt(power(avg(sin(radians(%1$I))),2) + power(avg(cos(radians(%1$I))),2)) < 0.000001 then null else mod(degrees(atan2(avg(sin(radians(%1$I))), avg(cos(radians(%1$I)))))::numeric + 360, 360) end, 'min', min(%1$I), 'max', max(%1$I), 'valid', count(%1$I), 'sum', sum(%1$I)))$f$, c);
    else
      parts := parts || format($f$jsonb_build_object(%1$L, jsonb_build_object('mean', avg(%1$I) filter (where %2$s), 'min', min(%1$I) filter (where %2$s), 'max', max(%1$I) filter (where %2$s), 'valid', count(%1$I) filter (where %2$s), 'sum', sum(%1$I) filter (where %2$s)))$f$, c, f);
    end if;
  end loop;
  execute format($q$select jsonb_build_object('count', count(*), 'first', min(reading_at), 'last', max(reading_at),
      'stats', jsonb_strip_nulls(%s) ,
      'deltaTemp', avg(ntc_temp_avg - air_temp_avg),
      'sensorMae', avg(abs(ghi_pyra_avg - ghi_net_avg)),
      'sensorPairs', count(*) filter (where ghi_pyra_avg is not null and ghi_net_avg is not null))
    from public.weather_readings where frequency = '15m' and ($1::timestamptz is null or reading_at >= $1) and ($2::timestamptz is null or reading_at < $2) and ($3::text is null or station = $3)$q$, array_to_string(parts, ' || '))
    into result using p_start, p_end, p_station;
  return result;
end $function$;