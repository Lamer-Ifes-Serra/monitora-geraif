import { createFileRoute } from "@tanstack/react-router";
import Page from "@/features/events/DataloggerCommunication";

export const Route = createFileRoute("/_authenticated/eventos/datalogger")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Datalogger e Comunicação — GERAIF" },
      { name: "description", content: "Datalogger e Comunicação da usina fotovoltaica na plataforma GERAIF." },
      { property: "og:title", content: "Datalogger e Comunicação — GERAIF" },
      { property: "og:description", content: "Datalogger e Comunicação da usina fotovoltaica." },
    ],
  }),
  component: Page,
});
