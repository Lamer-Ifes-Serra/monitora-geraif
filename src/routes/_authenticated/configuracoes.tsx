import { createFileRoute } from "@tanstack/react-router";
import Page from "@/features/Settings";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Configurações — GERAIF" },
      { name: "description", content: "Configurações da usina fotovoltaica na plataforma GERAIF." },
      { property: "og:title", content: "Configurações — GERAIF" },
      { property: "og:description", content: "Configurações da usina fotovoltaica." },
    ],
  }),
  component: Page,
});
