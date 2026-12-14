CREATE TABLE public.inverter_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inverter_id text NOT NULL,
  serial text,
  reading_at timestamptz NOT NULL,
  active_power_kw numeric,
  current_a numeric,
  current_b numeric,
  current_c numeric,
  internal_temp numeric,
  source text NOT NULL DEFAULT 'relatorio_excel',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (inverter_id, reading_at)
);
CREATE INDEX inverter_readings_at_idx ON public.inverter_readings (reading_at);
GRANT SELECT ON public.inverter_readings TO authenticated;
GRANT ALL ON public.inverter_readings TO service_role;
ALTER TABLE public.inverter_readings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read inverter readings" ON public.inverter_readings FOR SELECT TO authenticated USING (true);

CREATE TABLE public.inverter_daily (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inverter_id text NOT NULL,
  day date NOT NULL,
  energy_kwh numeric,
  revenue_brl numeric,
  source text NOT NULL DEFAULT 'relatorio_excel',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (inverter_id, day)
);
GRANT SELECT ON public.inverter_daily TO authenticated;
GRANT ALL ON public.inverter_daily TO service_role;
ALTER TABLE public.inverter_daily ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read inverter daily" ON public.inverter_daily FOR SELECT TO authenticated USING (true);