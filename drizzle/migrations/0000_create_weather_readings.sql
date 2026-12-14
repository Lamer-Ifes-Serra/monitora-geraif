CREATE TABLE public.weather_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  station text NOT NULL,
  frequency text NOT NULL,
  reading_date date NOT NULL,
  reading_time time NOT NULL,
  reading_at timestamptz NOT NULL,
  source_file text,
  internal_temp numeric,
  pressure_inst numeric, pressure_avg numeric, pressure_max numeric, pressure_min numeric,
  air_temp_inst numeric, air_temp_avg numeric, air_temp_max numeric, air_temp_min numeric,
  humidity_inst numeric, humidity_avg numeric, humidity_max numeric, humidity_min numeric,
  ghi_pyra_inst numeric, ghi_pyra_avg numeric, ghi_pyra_max numeric, ghi_pyra_min numeric,
  ghi_net_inst numeric, ghi_net_avg numeric, ghi_net_max numeric, ghi_net_min numeric,
  reflected_inst numeric, reflected_avg numeric, reflected_max numeric, reflected_min numeric,
  ir_inst numeric, ir_avg numeric, ir_max numeric, ir_min numeric,
  spf_inst numeric, spf_avg numeric, spf_max numeric, spf_min numeric,
  net_rad_inst numeric, net_rad_avg numeric, net_rad_max numeric, net_rad_min numeric,
  ntc_temp_inst numeric, ntc_temp_avg numeric, ntc_temp_max numeric, ntc_temp_min numeric,
  wind_dir_avg numeric, wind_dir_max numeric, wind_dir_min numeric,
  wind_speed_avg numeric, wind_speed_max numeric, wind_speed_min numeric,
  soil_temp_inst numeric, soil_temp_avg numeric, soil_temp_max numeric, soil_temp_min numeric,
  soil_moisture_inst numeric, soil_moisture_avg numeric, soil_moisture_max numeric, soil_moisture_min numeric,
  precipitation numeric,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT weather_readings_unique UNIQUE (station, reading_at)
);
CREATE INDEX weather_readings_reading_at_idx ON public.weather_readings (reading_at DESC);
GRANT SELECT ON public.weather_readings TO authenticated;
GRANT ALL ON public.weather_readings TO service_role;
ALTER TABLE public.weather_readings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read weather" ON public.weather_readings FOR SELECT TO authenticated USING (true);
COMMENT ON TABLE public.weather_readings IS 'Leituras de 15 min da estação meteorológica (TXT do datalogger, 60 campos).';