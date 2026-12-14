import { createFileRoute } from "@tanstack/react-router";
import Page from "@/features/analysis/DataQuality";

export const Route = createFileRoute("/_authenticated/analise/qualidade")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Dados e Qualidade — GERAIF" },
      { name: "description", content: "Dados e Qualidade da usina fotovoltaica na plataforma GERAIF." },
      { property: "og:title", content: "Dados e Qualidade — GERAIF" },
      { property: "og:description", content: "Dados e Qualidade da usina fotovoltaica." },
    ],
  }),
  component: Page,
});
