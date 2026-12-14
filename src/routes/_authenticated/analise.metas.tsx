import { createFileRoute } from "@tanstack/react-router";
import Page from "@/features/analysis/Goals";

export const Route = createFileRoute("/_authenticated/analise/metas")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Metas e Geração Esperada — GERAIF" },
      { name: "description", content: "Metas, geração realizada e modelo de geração esperada da usina fotovoltaica." },
      { property: "og:title", content: "Metas e Geração Esperada — GERAIF" },
      { property: "og:description", content: "Compare a geração realizada com as metas e com o modelo esperado." },
    ],
  }),
  component: Page,
});
