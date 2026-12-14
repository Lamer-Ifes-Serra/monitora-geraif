import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Role = "admin" | "operador" | "analista" | "observador";
export type Permission = "view" | "ack_alarms" | "export" | "configure" | "manage_users";

export const ROLE_INFO: Record<Role, { label: string; desc: string; perms: Permission[]; tone: string }> = {
  admin: { label: "Administrador", desc: "Acesso total: configurações, dados e usuários", perms: ["view", "ack_alarms", "export", "configure", "manage_users"], tone: "text-crit bg-crit/10 border-crit/30" },
  operador: { label: "Operador", desc: "Monitora, trata alarmes e exporta dados", perms: ["view", "ack_alarms", "export"], tone: "text-data bg-data/10 border-data/30" },
  analista: { label: "Analista", desc: "Visualiza análises e exporta dados", perms: ["view", "export"], tone: "text-purple bg-purple/10 border-purple/30" },
  observador: { label: "Observador", desc: "Apenas visualiza métricas e gráficos", perms: ["view"], tone: "text-muted-foreground bg-muted border-border" },
};
export const PERM_LABEL: Record<Permission, string> = {
  view: "Visualizar", ack_alarms: "Tratar alarmes", export: "Exportar", configure: "Configurar", manage_users: "Gerenciar usuários",
};
const RANK: Role[] = ["admin", "operador", "analista", "observador"];

type Ctx = { user: User | null; role: Role; fullName: string; can: (p: Permission) => boolean; signOut: () => Promise<void> };
const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ user, children }: { user: User; children: ReactNode }) {
  const [role, setRole] = useState<Role>("observador");
  const [fullName, setFullName] = useState(user.email ?? "");
  useEffect(() => {
    supabase.from("user_roles").select("role").eq("user_id", user.id).then(({ data }) => {
      const roles = (data ?? []).map((r) => r.role as Role);
      setRole(RANK.find((r) => roles.includes(r)) ?? "observador");
    });
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data?.full_name) setFullName(data.full_name);
    });
  }, [user.id]);
  const value: Ctx = {
    user, role, fullName,
    can: (p) => ROLE_INFO[role].perms.includes(p),
    signOut: async () => { await supabase.auth.signOut(); },
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const c = useContext(AuthCtx);
  if (!c) throw new Error("useAuth outside AuthProvider");
  return c;
}
