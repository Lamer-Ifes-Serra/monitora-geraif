CREATE OR REPLACE FUNCTION public.weather_period_summary(p_start timestamp with time zone DEFAULT NULL::timestamp with time zone, p_end timestamp with time zone DEFAULT NULL::timestamp with time zone, p_station text DEFAULT NULL::text)
 RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path TO 'public'
AS $function$
declare parts text[] := '{}'; c text; f text; result jsonb;
begin
  if auth.uid() is null then
    return jsonb_build_object('count', 0, 'first', null, 'last', null, 'stats', '{}'::jsonb, 'deltaTemp', null, 'sensorMae', null, 'sensorPairs', 0);
  end if;
  for c in select column_name from information_schema.columns where table_schema = 'public' and table_name = 'weather_readings' and data_type = 'numeric' order by ordinal_position loop
    if c like 'ghi_pyra%' then f := 'ghi_pyra_avg > 5';
    elsif c like 'ghi_net%' then f := 'ghi_net_avg > 5';
    elsif c like 'reflected%' or c like 'ir\_%' or c like 'spf%' then f := 'coalesce(ghi_pyra_avg, ghi_net_avg) > 5';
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

CREATE OR REPLACE FUNCTION public.weather_period_series(p_bucket text, p_start timestamp with time zone DEFAULT NULL::timestamp with time zone, p_end timestamp with time zone DEFAULT NULL::timestamp with time zone, p_station text DEFAULT 'EMA_SER_01'::text)
 RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path TO 'public'
AS $function$
declare cols text := ''; k text; f text; result jsonb;
begin
  if p_bucket not in ('day','month','year') then raise exception 'bucket inválido'; end if;
  foreach k in array array['ghi_pyra','ghi_net','air_temp','humidity','wind_speed','pressure','ntc_temp','reflected','ir','spf','net_rad','soil_temp','soil_moisture'] loop
    f := case when k in ('ghi_pyra','ghi_net') then k || '_avg > 5' when k in ('reflected','ir','spf') then 'coalesce(ghi_pyra_avg, ghi_net_avg) > 5' else 'true' end;
    cols := cols || format(', avg(%1$I) filter (where %4$s) as %1$I, min(%2$I) filter (where %4$s) as %2$I, max(%3$I) filter (where %4$s) as %3$I', k || '_avg', k || '_min', k || '_max', f);
    if k <> 'wind_speed' then cols := cols || format(', avg(%1$I) filter (where %2$s) as %1$I', k || '_inst', f); end if;
  end loop;
  cols := cols || ', sum(precipitation) as precipitation, avg(internal_temp) as internal_temp, mod((degrees(atan2(avg(sin(radians(wind_dir_avg))), avg(cos(radians(wind_dir_avg))))) + 360)::numeric, 360) as wind_dir_avg, count(*) as count';
  execute format('select coalesce(jsonb_agg(to_jsonb(t) order by t.bucket), ''[]''::jsonb) from (select to_char(date_trunc(%L, reading_at at time zone ''America/Sao_Paulo''), ''YYYY-MM-DD'') as bucket %s from public.weather_readings where frequency = ''15m'' and station = $1 and ($2::timestamptz is null or reading_at >= $2) and ($3::timestamptz is null or reading_at < $3) group by 1) t', p_bucket, cols)
    into result using p_station, p_start, p_end;
  return result;
end $function$;