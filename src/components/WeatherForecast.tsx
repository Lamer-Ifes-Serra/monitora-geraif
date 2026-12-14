import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icons';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

const todayISO = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const ptDate = (iso: string) => iso.split('-').reverse().join('/');

/** Shows today's live forecast, or the Open-Meteo historical forecast for a past day when `date` is given. */
export function WeatherForecast({ date }: { date?: string | undefined } = {}) {
  const today = todayISO();
  const past = Boolean(date && date < today);
  const shownDate = past ? date! : today;
  const [weatherOpen, setWeatherOpen] = useState(false);
  const [weather, setWeather] = useState<{
    temperature: number; apparent: number; humidity: number; wind: number;
    precipitation: number; max: number; min: number; code: number;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setWeather(null);
    if (past) {
      fetch(`https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=-20.1286&longitude=-40.3078&start_date=${shownDate}&end_date=${shownDate}&daily=weather_code,temperature_2m_max,temperature_2m_min,temperature_2m_mean,apparent_temperature_mean,precipitation_probability_max,wind_speed_10m_max,relative_humidity_2m_mean&timezone=America%2FSao_Paulo`, { signal: controller.signal })
        .then(r => r.ok ? r.json() : Promise.reject())
        .then(({ daily: d }) => d.temperature_2m_mean?.[0] == null ? Promise.reject() : setWeather({
          temperature: d.temperature_2m_mean[0], apparent: d.apparent_temperature_mean[0] ?? d.temperature_2m_mean[0],
          humidity: Math.round(d.relative_humidity_2m_mean[0] ?? 0), wind: d.wind_speed_10m_max[0] ?? 0,
          precipitation: d.precipitation_probability_max[0] ?? 0, max: d.temperature_2m_max[0], min: d.temperature_2m_min[0], code: d.weather_code[0] ?? 3,
        }))
        .catch(() => setWeather(null));
      return () => controller.abort();
    }
    fetch('https://api.open-meteo.com/v1/forecast?latitude=-20.1286&longitude=-40.3078&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=America%2FSao_Paulo&forecast_days=1', { signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => setWeather({
        temperature: data.current.temperature_2m,
        apparent: data.current.apparent_temperature,
        humidity: data.current.relative_humidity_2m,
        wind: data.current.wind_speed_10m,
        precipitation: data.daily.precipitation_probability_max[0],
        max: data.daily.temperature_2m_max[0],
        min: data.daily.temperature_2m_min[0],
        code: data.current.weather_code,
      }))
      .catch(() => setWeather(null));
    return () => controller.abort();
  }, [past, shownDate]);

  return (
<Popover open={weatherOpen} onOpenChange={setWeatherOpen}><div className="ml-auto relative">
          <PopoverTrigger asChild><Button variant="ghost" aria-label="Previsão do tempo" className={`h-auto min-h-14 w-full max-w-sm items-center gap-3 rounded-lg border px-3 py-3 transition-all ${weatherOpen ? 'bg-accent border-data' : 'bg-card border-border hover:border-input'}`}>
            <span className="h-8 w-8 shrink-0 rounded-md bg-irr/10 text-irr flex items-center justify-center">
              <Icon name={weather?.code === 0 ? 'sun' : 'weather'} className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1 text-left">
              <span className="block text-[14px] font-medium text-foreground">
                {weather ? `${weather.temperature.toFixed(0)}°C · ` : ''}{weather ? (weather.code === 0 ? 'Céu limpo' : weather.code <= 3 ? 'Parcialmente nublado' : weather.code >= 51 ? 'Chuva' : 'Nublado') : 'Previsão indisponível'}
              </span>
              <span className="block text-[11px] text-muted-foreground">{past ? `Previsão do tempo · ${ptDate(shownDate)}` : `Previsão do tempo · Hoje, ${ptDate(today)}`}</span>
            </span>
            <Icon name="chevron" className={`ml-2 h-3.5 w-3.5 shrink-0 text-data transition-transform ${weatherOpen ? 'rotate-180' : ''}`} />
          </Button>
          </PopoverTrigger>{weatherOpen && (
            <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] p-0 overflow-hidden">
              <div className="p-4 border-b border-border bg-gradient-to-r from-accent to-card">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-data">Serra, Espírito Santo</div>
                    <div className="font-display text-lg text-foreground mt-1">{past ? `Previsão para ${ptDate(shownDate)}` : `Condições de hoje · ${ptDate(today)}`}</div>
                  </div>
                  <Icon name="weather" className="w-9 h-9 text-irr" />
                </div>
              </div>
              {weather ? (
                <div className="p-4">
                  <div className="flex items-end gap-3 mb-4">
                    <span className="font-mono text-4xl text-foreground">{weather.temperature.toFixed(1)}°</span>
                    <span className="text-[11px] text-muted-foreground pb-1">{past ? 'Média do dia · ' : ''}Sensação de {weather.apparent.toFixed(1)}°C</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ['Máx. / Mín.', `${weather.max.toFixed(0)}° / ${weather.min.toFixed(0)}°`],
                      ['Umidade', `${weather.humidity}%`],
                      [past ? 'Vento máx.' : 'Vento', `${weather.wind.toFixed(1)} km/h`],
                      ['Chance de chuva', `${weather.precipitation}%`],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-lg bg-secondary p-2.5">
                        <div className="text-[9px] uppercase tracking-wider text-muted-foreground">{label}</div>
                        <div className="font-mono text-[12px] text-foreground mt-0.5">{value}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 text-[9px] text-muted-foreground">{past ? `Previsão registrada para ${ptDate(shownDate)} (histórico de previsões Open-Meteo).` : 'Dados meteorológicos online fornecidos por Open-Meteo.'}</div>
                </div>
              ) : (
                <div className="p-5 text-[12px] text-muted-foreground">Não foi possível consultar a previsão online para esta data. Os indicadores locais continuam disponíveis.</div>
              )}
            </PopoverContent>
          )}
        </div></Popover>
  );
}
