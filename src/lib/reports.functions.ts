import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { validWeatherDate } from '@/lib/weather-data';
import { REPORT_IDS } from '@/lib/reports';
import { buildReport } from '@/lib/reports.server';

/** Monta um relatório temático com os dados reais do período escolhido. */
export const getReport = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ type: z.enum(REPORT_IDS), granularity: z.enum(['day', 'week', 'month', 'year', 'all']), date: z.string().refine(validWeatherDate) }).parse(input))
  .handler(async ({ data, context }) => buildReport(context.supabase, data.type, data.granularity, data.date));
