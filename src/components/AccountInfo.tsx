import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, SectionHeader } from "@/components/geraif";
import { useAuth, ROLE_INFO } from "@/lib/auth";

export function AccountInfo() {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function sendEmail(): Promise<void> {
    const email = auth.user?.email;
    if (!email) return;
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (error) { toast.error("Não foi possível enviar o e-mail. Tente novamente em instantes."); return; }
    setSent(true);
    toast.success("E-mail de confirmação enviado.");
  }

  const role = ROLE_INFO[auth.role];
  return (
    <div className="space-y-4">
      <Card className="p-5">
        <SectionHeader>Informações da conta</SectionHeader>
        <div className="mt-2 grid gap-3 text-[13px] md:grid-cols-3">
          <div><div className="text-[11px] text-muted-foreground">Nome</div>{auth.fullName || "—"}</div>
          <div><div className="text-[11px] text-muted-foreground">E-mail</div>{auth.user?.email || "—"}</div>
          <div><div className="text-[11px] text-muted-foreground">Nível de acesso</div><span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${role.tone}`}>{role.label}</span></div>
        </div>
      </Card>
      <Card className="p-5">
        <SectionHeader>Trocar senha</SectionHeader>
        <div className="mt-2 grid max-w-md gap-3">
          <p className="text-[12px] text-muted-foreground">Enviaremos um e-mail de confirmação para <span className="text-foreground">{auth.user?.email}</span> com o link para definir a nova senha.</p>
          <button type="button" onClick={sendEmail} disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-[13px] font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50">{busy ? "Enviando…" : sent ? "Reenviar e-mail de confirmação" : "Enviar e-mail de confirmação"}</button>
        </div>
      </Card>
    </div>
  );
}
