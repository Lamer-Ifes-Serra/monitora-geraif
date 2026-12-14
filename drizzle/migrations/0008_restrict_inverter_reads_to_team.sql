CREATE OR REPLACE FUNCTION public.has_any_role(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id) $$;

DROP POLICY IF EXISTS "authenticated read inverter dc" ON public.inverter_dc_readings;
CREATE POLICY "team read inverter dc" ON public.inverter_dc_readings FOR SELECT TO authenticated USING (public.has_any_role(auth.uid()));

DROP POLICY IF EXISTS "authenticated read inverter readings" ON public.inverter_readings;
CREATE POLICY "team read inverter readings" ON public.inverter_readings FOR SELECT TO authenticated USING (public.has_any_role(auth.uid()));

DROP POLICY IF EXISTS "authenticated read inverter daily" ON public.inverter_daily;
CREATE POLICY "team read inverter daily" ON public.inverter_daily FOR SELECT TO authenticated USING (public.has_any_role(auth.uid()));