import { createFileRoute } from "@tanstack/react-router";
import Page from "@/features/Reports";

export const Route = createFileRoute("/_authenticated/relatorios")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Relatórios — GERAIF" },
      { name: "description", content: "Relatórios da usina fotovoltaica na plataforma GERAIF." },
      { property: "og:title", content: "Relatórios — GERAIF" },
      { property: "og:description", content: "Relatórios da usina fotovoltaica." },
    ],
  }),
  component: Page,
});
