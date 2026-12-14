import { createFileRoute } from "@tanstack/react-router";
import Page from "@/features/Overview";

export const Route = createFileRoute("/_authenticated/visao-geral")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Visão Geral — GERAIF" },
      { name: "description", content: "Visão Geral da usina fotovoltaica na plataforma GERAIF." },
      { property: "og:title", content: "Visão Geral — GERAIF" },
      { property: "og:description", content: "Visão Geral da usina fotovoltaica." },
    ],
  }),
  component: Page,
});
