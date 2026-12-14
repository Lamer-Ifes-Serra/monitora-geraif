create or replace function public.weather_period_series(p_bucket text, p_start timestamptz default null, p_end timestamptz default null, p_station text default 'EMA_SER_01')
returns jsonb language plpgsql stable security invoker set search_path = public as $$
declare cols text := ''; k text; result jsonb;
begin
  if p_bucket not in ('day','month','year') then raise exception 'bucket inválido'; end if;
  foreach k in array array['ghi_pyra','ghi_net','air_temp','humidity','wind_speed','pressure','ntc_temp','reflected','ir','spf','net_rad','soil_temp','soil_moisture'] loop
    cols := cols || format(', avg(%1$I) as %1$I, min(%2$I) as %2$I, max(%3$I) as %3$I', k || '_avg', k || '_min', k || '_max');
    if k <> 'wind_speed' then cols := cols || format(', avg(%1$I) as %1$I', k || '_inst'); end if;
  end loop;
  cols := cols || ', avg(precipitation) as precipitation, avg(internal_temp) as internal_temp, mod((degrees(atan2(avg(sin(radians(wind_dir_avg))), avg(cos(radians(wind_dir_avg))))) + 360)::numeric, 360) as wind_dir_avg, count(*) as count';
  execute format('select coalesce(jsonb_agg(to_jsonb(t) order by t.bucket), ''[]''::jsonb) from (select to_char(date_trunc(%L, reading_at at time zone ''America/Sao_Paulo''), ''YYYY-MM-DD'') as bucket %s from public.weather_readings where frequency = ''15m'' and station = $1 and ($2::timestamptz is null or reading_at >= $2) and ($3::timestamptz is null or reading_at < $3) group by 1) t', p_bucket, cols)
    into result using p_station, p_start, p_end;
  return result;
end $$;
revoke all on function public.weather_period_series(text, timestamptz, timestamptz, text) from public, anon;
grant execute on function public.weather_period_series(text, timestamptz, timestamptz, text) to authenticated;