import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Card, SectionHeader } from "@/components/geraif";
import { useAuth, ROLE_INFO, PERM_LABEL, type Role } from "@/lib/auth";
import { listUsers, inviteUser, setUserRole, removeUser } from "@/lib/users.functions";

const ROLES = Object.keys(ROLE_INFO) as Role[];
const field = "w-full rounded-lg border border-input bg-background px-3 py-2 text-[13px] outline-none transition focus:border-primary";

function randomPassword(len = 12) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";
  const buf = new Uint32Array(len);
  crypto.getRandomValues(buf);
  return Array.from(buf, (n) => chars[n % chars.length]).join("");
}

function RolesLegend() {
  return (
    <Card>
      <div className="border-b border-border px-5 pb-2 pt-4"><SectionHeader>Níveis de Acesso</SectionHeader></div>
      <div className="divide-y divide-border">
        {ROLES.map((r) => (
          <div key={r} className="flex flex-wrap items-start justify-between gap-4 px-5 py-3.5">
            <div>
              <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${ROLE_INFO[r].tone}`}>{ROLE_INFO[r].label}</span>
              <div className="mt-1 text-[12px] text-muted-foreground">{ROLE_INFO[r].desc}</div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ROLE_INFO[r].perms.map((p) => (
                <span key={p} className="rounded border border-data/30 bg-data/10 px-2 py-0.5 font-mono text-[11px] text-data">{PERM_LABEL[p]}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function UsersManager() {
  const { can, user } = useAuth();
  const isAdmin = can("manage_users");
  const qc = useQueryClient();
  const list = useServerFn(listUsers);
  const invite = useServerFn(inviteUser);
  const setRole = useServerFn(setUserRole);
  const remove = useServerFn(removeUser);
  const users = useQuery({ queryKey: ["users"], queryFn: () => list(), enabled: isAdmin });
  const [form, setForm] = useState({ email: "", fullName: "", password: "", role: "observador" as Role });
  const [busy, setBusy] = useState(false);

  if (!isAdmin) return null;

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try { await fn(); toast.success(ok); qc.invalidateQueries({ queryKey: ["users"] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Erro"); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <SectionHeader>Convidar usuário</SectionHeader>
        <form className="grid gap-3 md:grid-cols-5" onSubmit={(e) => {
          e.preventDefault();
          run(() => invite({ data: form }), "Usuário criado").then(() => setForm({ email: "", fullName: "", password: "", role: "observador" }));
        }}>
          <input required placeholder="Nome" className={field} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <input required type="email" placeholder="E-mail" className={field} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <div className="flex gap-1">
            <input required minLength={8} type="text" placeholder="Senha inicial (8+)" className={field} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button type="button" title="Gerar senha aleatória" onClick={() => setForm({ ...form, password: randomPassword() })} className="shrink-0 rounded-lg border border-input px-2 text-[11px] text-muted-foreground transition hover:text-foreground">Gerar</button>
            <button type="button" title="Copiar senha" disabled={!form.password} onClick={() => navigator.clipboard.writeText(form.password).then(() => toast.success("Senha copiada"))} className="shrink-0 rounded-lg border border-input px-2 text-[11px] text-muted-foreground transition hover:text-foreground disabled:opacity-40">Copiar</button>
          </div>
          <select className={field} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_INFO[r].label}</option>)}
          </select>
          <button disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-[13px] font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50">Adicionar</button>
        </form>
        <p className="mt-2 text-[11px] text-muted-foreground">Envie a senha inicial à pessoa; ela pode trocá-la depois.</p>
      </Card>

      <Card>
        <div className="border-b border-border px-5 pb-2 pt-4"><SectionHeader>Usuários ({users.data?.length ?? 0})</SectionHeader></div>
        <div className="divide-y divide-border">
          {users.isLoading && <div className="px-5 py-4 text-[12px] text-muted-foreground">Carregando…</div>}
          {users.data?.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <div>
                <div className="text-[13px] font-medium">{u.full_name} {u.id === user?.id && <span className="text-[11px] text-muted-foreground">(você)</span>}</div>
                <div className="text-[12px] text-muted-foreground">{u.email}</div>
              </div>
              <div className="flex items-center gap-2">
                <select disabled={busy || u.id === user?.id} className={`${field} w-40`} value={u.role}
                  onChange={(e) => run(() => setRole({ data: { userId: u.id, role: e.target.value as Role } }), "Nível atualizado")}>
                  {ROLES.map((r) => <option key={r} value={r}>{ROLE_INFO[r].label}</option>)}
                </select>
                {u.id !== user?.id && (
                  <button disabled={busy} onClick={() => confirm(`Remover ${u.email}?`) && run(() => remove({ data: { userId: u.id } }), "Usuário removido")}
                    className="rounded-lg border border-crit/30 px-3 py-2 text-[12px] text-crit transition hover:bg-crit/10">Remover</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
      <RolesLegend />
    </div>
  );
}
