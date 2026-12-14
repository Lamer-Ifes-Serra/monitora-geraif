import { createFileRoute } from "@tanstack/react-router";
import Page from "@/features/monitoring/ElectricalMeasurements";

export const Route = createFileRoute("/_authenticated/monitoramento/medicoes")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Medições Elétricas — GERAIF" },
      { name: "description", content: "Medições Elétricas da usina fotovoltaica na plataforma GERAIF." },
      { property: "og:title", content: "Medições Elétricas — GERAIF" },
      { property: "og:description", content: "Medições Elétricas da usina fotovoltaica." },
    ],
  }),
  component: Page,
});
