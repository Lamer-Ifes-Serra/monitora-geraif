import { createFileRoute } from "@tanstack/react-router";
import Page from "@/features/monitoring/Performance";

export const Route = createFileRoute("/_authenticated/monitoramento/desempenho")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Desempenho — GERAIF" },
      { name: "description", content: "Desempenho da usina fotovoltaica na plataforma GERAIF." },
      { property: "og:title", content: "Desempenho — GERAIF" },
      { property: "og:description", content: "Desempenho da usina fotovoltaica." },
    ],
  }),
  component: Page,
});
