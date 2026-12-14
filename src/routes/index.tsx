import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "GERAIF — Monitoramento Fotovoltaico" },
      { name: "description", content: "Plataforma de monitoramento e eficiência energética da usina fotovoltaica." },
      { property: "og:title", content: "GERAIF — Monitoramento Fotovoltaico" },
      { property: "og:description", content: "Geração, inversores, meteorologia e alarmes da usina." },
    ],
  }),
  beforeLoad: () => { throw redirect({ to: "/visao-geral" }); },
});
