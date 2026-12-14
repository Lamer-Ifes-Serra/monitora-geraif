-- Evaluar a checagem de equipe uma única vez por consulta (InitPlan) em vez de linha a linha.
DROP POLICY IF EXISTS "team read inverter dc" ON public.inverter_dc_readings;
CREATE POLICY "team read inverter dc" ON public.inverter_dc_readings
  FOR SELECT TO authenticated
  USING ((SELECT public.has_any_role(auth.uid())));

DROP POLICY IF EXISTS "team read inverter readings" ON public.inverter_readings;
CREATE POLICY "team read inverter readings" ON public.inverter_readings
  FOR SELECT TO authenticated
  USING ((SELECT public.has_any_role(auth.uid())));

DROP POLICY IF EXISTS "team read inverter daily" ON public.inverter_daily;
CREATE POLICY "team read inverter daily" ON public.inverter_daily
  FOR SELECT TO authenticated
  USING ((SELECT public.has_any_role(auth.uid())));