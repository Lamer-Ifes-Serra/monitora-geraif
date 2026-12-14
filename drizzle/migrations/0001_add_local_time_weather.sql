ALTER TABLE public.weather_readings
  ADD COLUMN reading_local timestamp GENERATED ALWAYS AS ((reading_date + reading_time) - interval '3 hours') STORED;
COMMENT ON COLUMN public.weather_readings.reading_date IS 'Data em UTC (campo 3 do TXT)';
COMMENT ON COLUMN public.weather_readings.reading_time IS 'Hora em UTC (campo 4 do TXT)';
COMMENT ON COLUMN public.weather_readings.reading_local IS 'Data e hora de Brasília (UTC-3), calculada; o dia pode mudar';