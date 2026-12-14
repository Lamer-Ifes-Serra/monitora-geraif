import { createFileRoute } from "@tanstack/react-router";
import Page from "@/features/events/AlarmsOccurrences";

export const Route = createFileRoute("/_authenticated/eventos/alarmes")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Alarmes e Ocorrências — GERAIF" },
      { name: "description", content: "Alarmes e Ocorrências da usina fotovoltaica na plataforma GERAIF." },
      { property: "og:title", content: "Alarmes e Ocorrências — GERAIF" },
      { property: "og:description", content: "Alarmes e Ocorrências da usina fotovoltaica." },
    ],
  }),
  component: Page,
});
