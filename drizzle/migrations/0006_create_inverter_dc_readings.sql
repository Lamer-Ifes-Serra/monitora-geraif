CREATE TABLE public.inverter_dc_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inverter_id text NOT NULL,
  reading_at timestamptz NOT NULL,
  channel_type text NOT NULL CHECK (channel_type IN ('mppt','string')),
  channel smallint NOT NULL,
  power_kw numeric,
  voltage_v numeric,
  current_a numeric,
  source text NOT NULL DEFAULT 'relatorio_excel',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (inverter_id, reading_at, channel_type, channel)
);
GRANT SELECT ON public.inverter_dc_readings TO authenticated;
GRANT ALL ON public.inverter_dc_readings TO service_role;
ALTER TABLE public.inverter_dc_readings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read inverter dc" ON public.inverter_dc_readings FOR SELECT TO authenticated USING (true);
CREATE INDEX inverter_dc_readings_time_idx ON public.inverter_dc_readings (reading_at);
ALTER TABLE public.inverter_readings ADD COLUMN IF NOT EXISTS insulation_kohm numeric, ADD COLUMN IF NOT EXISTS leakage_a numeric, ADD COLUMN IF NOT EXISTS reactive_kvar numeric;