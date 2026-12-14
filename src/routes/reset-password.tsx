import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Wordmark } from "@/components/Logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Redefinir senha — GERAIF" },
    { name: "description", content: "Defina uma nova senha de acesso à plataforma GERAIF." },
    { property: "og:title", content: "Redefinir senha — GERAIF" },
    { property: "og:description", content: "Defina uma nova senha de acesso à plataforma GERAIF." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw !== pw2) { setError("As senhas não coincidem."); return; }
    setBusy(true); setError("");
    const { error: failure } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (failure) { setError("Link inválido ou expirado. Solicite um novo na tela de entrada."); return; }
    toast.success("Senha redefinida com sucesso.");
    navigate({ to: "/visao-geral" });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-background px-6">
      <Wordmark />
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-card p-6">
        <h1 className="font-display text-xl font-semibold">Redefinir senha</h1>
        <input required minLength={8} type="password" autoComplete="new-password" placeholder="Nova senha (8+)" className="entry-input" value={pw} onChange={(e) => setPw(e.target.value)} />
        <input required minLength={8} type="password" autoComplete="new-password" placeholder="Confirmar nova senha" className="entry-input" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        {error && <p role="alert" className="text-xs text-crit">{error}</p>}
        <Button disabled={busy} className="w-full bg-sun font-semibold">{busy ? "Aguarde…" : "Salvar nova senha"}</Button>
      </form>
    </div>
  );
}
