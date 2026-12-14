import { PageSkeleton } from '@/components/PageSkeleton';
import { createFileRoute, useRouter } from "@tanstack/react-router";
import Page from "@/features/monitoring/Meteorology";
import { weatherMetadataOptions, weatherPeriodOptions } from '@/lib/weather-queries';
import { validWeatherDate, type WeatherSearch } from '@/lib/weather-data';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute("/_authenticated/monitoramento/meteorologia")({
  validateSearch: (search: Record<string, unknown>): WeatherSearch => ({
    granularity: search['granularity'] === 'week' || search['granularity'] === 'month' || search['granularity'] === 'year' || search['granularity'] === 'all' ? search['granularity'] : 'day',
    date: validWeatherDate(search['date']) ? search['date'] : '',
    page: Number.isInteger(Number(search['page'])) && Number(search['page']) >= 0 ? Math.min(Number(search['page']), 100000) : 0,
    tab: search['tab'] === 'more' ? 'more' : 'main',
  }),
  loaderDeps: ({ search }) => ({ granularity: search.granularity, date: search.date }),
  loader: async ({ context, deps }) => {
    const metadata = await context.queryClient.ensureQueryData(weatherMetadataOptions);
    await context.queryClient.ensureQueryData(weatherPeriodOptions({ ...deps, date: deps.date || metadata.defaultDate, tab: 'main', page: 0 }, metadata.station ?? 'EMA_SER_01'));
  },
  pendingMs: 0,
  pendingComponent: () => <PageSkeleton path="/monitoramento/meteorologia" />,
  errorComponent: WeatherError,
  notFoundComponent: () => <div className="p-6">Estação não encontrada.</div>,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Meteorologia — GERAIF" },
      { name: "description", content: "Meteorologia da usina fotovoltaica na plataforma GERAIF." },
      { property: "og:title", content: "Meteorologia — GERAIF" },
      { property: "og:description", content: "Meteorologia da usina fotovoltaica." },
    ],
  }),
  component: Page,
});

function WeatherError() {
  const router = useRouter();
  return <div className="space-y-3 p-6" role="alert"><h1 className="font-display text-lg">Não foi possível consultar a Meteorologia</h1><Button variant="outline" onClick={() => void router.invalidate()}>Tentar novamente</Button></div>;
}
