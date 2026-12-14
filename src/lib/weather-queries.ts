import { queryOptions } from '@tanstack/react-query';
import { getWeatherMetadata, getWeatherPeriod } from '@/lib/weather.functions';
import type { WeatherSearch } from '@/lib/weather-data';

export const weatherMetadataOptions = queryOptions({ queryKey: ['weather-metadata'], queryFn: () => getWeatherMetadata(), staleTime: 60000 });
export const weatherPeriodOptions = (search: WeatherSearch, station: string) => queryOptions({ queryKey: ['weather-period', search.granularity, search.date, station], queryFn: () => getWeatherPeriod({ data: { granularity: search.granularity, date: search.date, station } }), staleTime: 60000 });