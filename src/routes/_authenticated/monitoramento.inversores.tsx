import { PageSkeleton } from '@/components/PageSkeleton';
import { createFileRoute } from "@tanstack/react-router";
import Page, { inverterDayOptions, inverterMetadataOptions } from "@/features/monitoring/Inverters";

export const Route = createFileRoute("/_authenticated/monitoramento/inversores")({
  loader: async ({ context }) => {
    const meta = await context.queryClient.ensureQueryData(inverterMetadataOptions);
    await context.queryClient.ensureQueryData(inverterDayOptions(meta.defaultDate ?? '2026-10-21'));
  },
  pendingMs: 0,
  pendingComponent: () => <PageSkeleton path="/monitoramento/inversores" />,
  errorComponent: () => <div className="p-6" role="alert">Não foi possível consultar os inversores.</div>,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Inversores — GERAIF" },
      { name: "description", content: "Inversores da usina fotovoltaica na plataforma GERAIF." },
      { property: "og:title", content: "Inversores — GERAIF" },
      { property: "og:description", content: "Inversores da usina fotovoltaica." },
    ],
  }),
  component: Page,
});
