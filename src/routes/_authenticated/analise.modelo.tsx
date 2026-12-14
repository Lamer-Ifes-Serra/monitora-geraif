import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/analise/modelo")({
  beforeLoad: () => { throw redirect({ to: "/analise/metas" }); },
});
