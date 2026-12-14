import { describe, expect, it } from 'vitest';
import { extraWeatherColumns, extraWeatherValues } from '@/lib/report-weather';
import { WEATHER_METRICS } from '@/lib/weather-data';
import { toCsv } from '@/lib/reports';

describe('variáveis restantes do relatório meteorológico', () => {
  it('contempla todas as variáveis da estação além das oito já incluídas', () => {
    const keys = extraWeatherColumns().map(column => column.key);
    expect(keys).toEqual(['pressure', 'internal_temp', 'reflected', 'ir', 'spf', 'net_rad', 'soil_temp', 'soil_moisture']);
    expect(new Set([...keys, 'ghi_pyra', 'ghi_net', 'air_temp', 'ntc_temp', 'humidity', 'wind_speed', 'wind_dir', 'precipitation']).size).toBe(WEATHER_METRICS.length);
  });
  it('preserva leituras reais, zeros, negativos válidos e ausência em qualquer resolução', () => {
    const values = extraWeatherValues({ pressure_avg: 1013.25, internal_temp: 30.42, reflected_avg: 0, ir_avg: 250.76, spf_avg: 12.5, net_rad_avg: -35.1, soil_temp_avg: 23.45, soil_moisture_avg: null });
    expect(values).toEqual({ pressure: 1013.25, internal_temp: 30.42, reflected: 0, ir: 250.76, spf: 12.5, net_rad: -35.1, soil_temp: 23.45, soil_moisture: null });
    expect(toCsv({ columns: extraWeatherColumns(), rows: [values] }).split('\r\n')[1]).toBe('1013,25;30,42;0;250,76;12,5;-35,1;23,45;');
  });
});