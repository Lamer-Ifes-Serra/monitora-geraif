import { createFileRoute } from "@tanstack/react-router";
import Page from "@/features/monitoring/StringsPV";

export const Route = createFileRoute("/_authenticated/monitoramento/strings")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Strings PV — GERAIF" },
      { name: "description", content: "Strings PV da usina fotovoltaica na plataforma GERAIF." },
      { property: "og:title", content: "Strings PV — GERAIF" },
      { property: "og:description", content: "Strings PV da usina fotovoltaica." },
    ],
  }),
  component: Page,
});
