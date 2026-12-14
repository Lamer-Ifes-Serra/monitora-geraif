import { createFileRoute } from "@tanstack/react-router";
import Page from "@/features/analysis/EnergyEfficiency";

export const Route = createFileRoute("/_authenticated/analise/eficiencia")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Eficiência Energética — GERAIF" },
      { name: "description", content: "Eficiência Energética da usina fotovoltaica na plataforma GERAIF." },
      { property: "og:title", content: "Eficiência Energética — GERAIF" },
      { property: "og:description", content: "Eficiência Energética da usina fotovoltaica." },
    ],
  }),
  component: Page,
});
