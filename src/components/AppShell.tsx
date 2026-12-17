import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, LogOut, Menu, Activity, ChartNoAxesCombined, Leaf, Settings, Bell, FileChartColumn, PanelLeftClose, PanelLeftOpen, LayoutGrid, type LucideIcon } from "lucide-react";
import { PageLoadGate, PageSkeleton } from "@/components/PageSkeleton";
import { DataloggerStatus } from "@/components/DataloggerStatus";
import { PlantSelector } from '@/components/PlantSelector';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Wordmark } from "@/components/Logo";
import { useAuth, ROLE_INFO } from "@/lib/auth";

type Item = { label: string; to: string; icon?: LucideIcon };
type Group = { label: string; items: Item[]; icon: LucideIcon };
export const NAV: (Item | Group)[] = [
  { label: "Visão Geral", to: "/visao-geral", icon: LayoutGrid },
  { label: "Monitoramento", icon: Activity, items: [
    { label: "Desempenho", to: "/monitoramento/desempenho" },
    { label: "Inversores", to: "/monitoramento/inversores" },
    { label: "Strings PV", to: "/monitoramento/strings" },
    { label: "Meteorologia", to: "/monitoramento/meteorologia" },
    { label: "Medições Elétricas", to: "/monitoramento/medicoes" },
  ] },
  { label: "Análise", icon: ChartNoAxesCombined, items: [
    { label: "Eficiência Energética", to: "/analise/eficiencia" },
    { label: "Metas e Geração Esperada", to: "/analise/metas" },
    { label: "Dados e Qualidade", to: "/analise/qualidade" },
  ] },
  { label: "Eventos", icon: Bell, items: [
    { label: "Alarmes e Ocorrências", to: "/eventos/alarmes" },
    { label: "Datalogger e Comunicação", to: "/eventos/datalogger" },
  ] },
  { label: "Contribuições ambientais", to: "/contribuicoes-ambientais", icon: Leaf },
  { label: "Relatórios", to: "/relatorios", icon: FileChartColumn },
  { label: "Configurações", to: "/configuracoes", icon: Settings },
];
const flat = NAV.flatMap((n) => ("items" in n ? n.items : [n]));
const mainNav = NAV.filter((entry) => 'items' in entry || entry.to !== '/configuracoes');
const settingsItem = flat.find((entry) => entry.to === '/configuracoes');

/** Mostra as duas primeiras letras do usuário e oculta o resto com *, mantendo o domínio. */
const maskEmail = (email: string) => { const [name = '', domain = ''] = email.split('@'); return `${name.slice(0, 2)}${'*'.repeat(Math.max(4, name.length - 2))}@${domain}`; };

function SidebarFooter({ compact = false }: { compact?: boolean }) {
  const { fullName, role, signOut, user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  async function logout() {
    await qc.cancelQueries(); qc.clear();
    await signOut();
    navigate({ to: '/auth', replace: true });
  }
  return <div className={`flex shrink-0 flex-col gap-2 pb-4 pt-5 ${compact ? 'items-center px-1' : 'px-2'}`} onClick={(event) => event.stopPropagation()}>
    {settingsItem && (compact ? <Button variant="ghost" size="icon" className="h-10 w-10 text-muted-foreground transition-colors duration-300 ease-in-out [&_svg]:size-6" asChild><Link to="/configuracoes" aria-label="Configurações" title="Configurações" activeProps={{ className: 'bg-sidebar-accent text-brand-green' }}><Settings strokeWidth={1.6} /></Link></Button> : <NavLink item={settingsItem} />)}
    <DropdownMenu><DropdownMenuTrigger asChild>
      <Button variant="ghost" aria-label="Menu do usuário" title={fullName} className={compact ? 'h-10 w-10 p-0' : 'h-11 w-full justify-start gap-2 px-3'}>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sun text-xs font-bold text-primary-foreground">{fullName.slice(0,1).toUpperCase()}</span>
        {!compact && <><span className="min-w-0 flex-1 truncate text-left text-foreground">{fullName}</span><ChevronDown className="h-3 w-3 shrink-0" /></>}
      </Button>
    </DropdownMenuTrigger><DropdownMenuContent side="right" align="end" sideOffset={10} className="z-50 w-56 max-w-[calc(100vw-5rem)]"><DropdownMenuLabel><div>{fullName}</div>{user?.email && <div className="truncate text-[11px] font-normal text-muted-foreground">{maskEmail(user.email)}</div>}<span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] ${ROLE_INFO[role].tone}`}>{ROLE_INFO[role].label}</span></DropdownMenuLabel><DropdownMenuSeparator /><DropdownMenuItem onClick={logout} className="text-crit"><LogOut className="h-4 w-4" />Sair</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
  </div>;
}

function NavLink({ item, nested }: { item: Item; nested?: boolean }) {
  return (
    <Link to={item.to as "/"} className={`group relative flex h-9 items-center gap-2 rounded-lg px-3 text-[13px] text-muted-foreground transition-colors duration-300 ease-in-out hover:bg-sidebar-accent hover:text-foreground ${nested ? "ml-2" : "font-medium"}`}
      activeProps={{ className: "bg-sidebar-accent !text-foreground" }}>
      {({ isActive }) => (
        <>
          <span className={`absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-sun transition-all ${isActive ? "opacity-100" : "opacity-0"}`} />
          {nested && <span className={`h-1 w-1 rounded-full ${isActive ? "bg-primary" : "bg-muted-foreground/50"}`} />}
          {item.icon && (
            <item.icon strokeWidth={1.6} className={`size-6 shrink-0 transition-colors duration-300 ease-in-out ${isActive ? "text-brand-green" : "text-muted-foreground"}`} />
          )}
          <span>{item.label}</span>
        </>
      )}
    </Link>
  );
}

function Sidebar({ onNav, onCollapse }: { onNav?: () => void; onCollapse?: () => void }) {
  const [closed, setClosed] = useState<Record<string, boolean>>(() => Object.fromEntries(mainNav.filter((entry) => 'items' in entry).map((entry) => [entry.label, true])));
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Página efetivamente renderizada; difere de pathname enquanto a próxima carrega.
  const shownPath = useRouterState({ select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname });
  return (
    <aside className="flex h-full w-60 shrink-0 flex-col bg-sidebar" onClick={onNav}>
      <div className="flex items-center justify-between gap-2 px-4 pb-4 pt-5">
        <Wordmark />
        {onCollapse && <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-muted-foreground [&_svg]:size-6" aria-label="Esconder menu lateral" title="Esconder menu lateral" onClick={onCollapse}><PanelLeftClose /></Button>}
      </div>
      <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
        {mainNav.map((n) => "items" in n ? (
          <div key={n.label}>
            <Button variant="ghost" aria-expanded={!closed[n.label]} onClick={(e) => { e.stopPropagation(); setClosed((c) => ({ ...c, [n.label]: !c[n.label] })); }}
              className="flex h-9 w-full items-center justify-between px-3 py-2 text-[13px] font-medium tracking-normal text-muted-foreground transition-colors duration-300 ease-in-out hover:text-foreground [&>span>svg]:size-6">
              <span className="flex items-center gap-2">{(() => { const Icon = n.icon; const groupActive = n.items.some((i) => pathname.startsWith(i.to)); return <Icon strokeWidth={1.6} className={`size-6 shrink-0 transition-colors duration-300 ease-in-out ${groupActive ? "text-brand-green" : "text-muted-foreground"}`} />; })()}{n.label}</span><ChevronDown className={`h-3 w-3 transition-transform duration-300 ease-in-out ${closed[n.label] ? "-rotate-90" : ""}`} />
            </Button>
            <div className={`grid transition-all duration-300 ${closed[n.label] ? "grid-rows-[0fr]" : "grid-rows-[1fr]"}`}>
              <div inert={closed[n.label]} className="space-y-0.5 overflow-hidden">{n.items.map((i) => <NavLink key={i.to} item={i} nested />)}</div>
            </div>
          </div>
        ) : <NavLink key={n.to} item={n} />)}
      </nav>
      <SidebarFooter />
    </aside>
  );
}

function CollapsedSidebar({ onExpand }: { onExpand: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Página efetivamente renderizada; difere de pathname enquanto a próxima carrega.
  const shownPath = useRouterState({ select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname });
  return (
    <aside className="flex h-full w-14 flex-col items-center bg-sidebar pt-5">
      <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-muted-foreground [&_svg]:size-6" aria-label="Mostrar menu lateral" title="Mostrar menu lateral" onClick={onExpand}><PanelLeftOpen /></Button>
      <nav aria-label="Navegação recolhida" className="mt-6 flex min-h-0 w-full flex-1 flex-col items-center gap-2 overflow-y-auto px-1 py-3">
        {mainNav.map((entry) => {
          const Icon = entry.icon;
          if (!Icon) return null;
          const grouped = 'items' in entry;
          const active = grouped ? entry.items.some((item) => pathname.startsWith(item.to)) : pathname.startsWith(entry.to);
          const cls = `h-10 w-10 shrink-0 transition-colors duration-300 ease-in-out [&_svg]:size-6 ${active ? 'bg-sidebar-accent text-brand-green' : 'text-muted-foreground hover:text-foreground'}`;
          if (grouped) return (
            <DropdownMenu key={entry.label}>
              <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className={cls} aria-label={entry.label} title={entry.label}><Icon strokeWidth={1.6} /></Button></DropdownMenuTrigger>
              <DropdownMenuContent side="right" align="start" sideOffset={10} className="w-64 max-w-[calc(100vw-5rem)]">
                <DropdownMenuLabel>{entry.label}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {entry.items.map((item) => <DropdownMenuItem key={item.to} asChild className={pathname.startsWith(item.to) ? 'bg-sidebar-accent text-foreground' : ''}><Link to={item.to as '/'}>{item.label}</Link></DropdownMenuItem>)}
              </DropdownMenuContent>
            </DropdownMenu>
          );
          return <Button key={entry.to} variant="ghost" size="icon" className={cls} asChild><Link to={entry.to as '/'} aria-label={entry.label} title={entry.label}><Icon strokeWidth={1.6} /></Link></Button>;
        })}
      </nav>
      <SidebarFooter compact />
    </aside>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Página efetivamente renderizada; difere de pathname enquanto a próxima carrega.
  const shownPath = useRouterState({ select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname });
  const navigating = useRouterState({ select: (s) => s.status === 'pending' });
  const title = flat.find((i) => pathname.startsWith(i.to))?.label ?? "GERAIF";

  const [mobile, setMobile] = useState(false);
  const [sidebarHidden, setSidebarHidden] = useState(false);

  // The top wash runs from the panel edge down to the end of the first content row,
  // so it always stops before the cards below it.
  const frameRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const main = mainRef.current;
    if (!frame || !main) return;
    let row: Element | null = null;
    const apply = () => {
      const top = frame.getBoundingClientRect().top;
      const bottom = row?.getBoundingClientRect().bottom ?? headerRef.current?.getBoundingClientRect().bottom ?? top;
      const height = Math.max(0, Math.min(bottom - top, 320));
      frame.style.setProperty('--workspace-wash-h', `${height}px`);
    };
    const observer = new ResizeObserver(apply);
    const trackRow = () => {
      const page = main.firstElementChild;
      const next = page?.firstElementChild ?? page ?? null;
      if (next === row) return;
      if (row) observer.unobserve(row);
      row = next;
      if (row) observer.observe(row);
      apply();
    };
    trackRow();
    // Page content can mount after navigation (suspense/lazy), so re-track on DOM changes.
    const mutations = new MutationObserver(trackRow);
    mutations.observe(main, { childList: true, subtree: true });
    if (headerRef.current) observer.observe(headerRef.current);
    window.addEventListener('resize', apply);
    return () => {
      observer.disconnect();
      mutations.disconnect();
      window.removeEventListener('resize', apply);
    };
  }, [pathname]);

  return (
    <div className="flex h-svh overflow-hidden bg-sidebar">
      <div className="hidden shrink-0 lg:block">
        {sidebarHidden ? <CollapsedSidebar onExpand={() => setSidebarHidden(false)} /> : <Sidebar onCollapse={() => setSidebarHidden(true)} />}
      </div>
      {mobile && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="animate-in slide-in-from-left duration-300"><Sidebar onNav={() => setMobile(false)} /></div>
          <button aria-label="Fechar menu" className="flex-1 bg-background/70 backdrop-blur-sm" onClick={() => setMobile(false)} />
        </div>
      )}
      <div ref={frameRef} className={`workspace-frame flex flex-1 flex-col overflow-hidden ${sidebarHidden ? 'workspace-full' : ''}`}>
        <header ref={headerRef} className="workspace-header relative z-40 flex shrink-0 flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <button className="lg:hidden" aria-label="Abrir menu" onClick={() => setMobile(true)}><Menu className="h-5 w-5" /></button>
            <h1 className=" font-display text-[16px] font-semibold">{title}</h1>
          </div>
          <div className="flex items-center gap-4 text-[12px] text-muted-foreground">
             <PlantSelector />
            <DataloggerStatus />
          </div>
        </header>
        <main ref={mainRef} className="min-h-0 flex-1 overflow-y-auto">{navigating || shownPath !== pathname ? <PageSkeleton path={pathname} /> : <PageLoadGate key={shownPath} path={shownPath}>{children}</PageLoadGate>}</main>
      </div>
    </div>
  );
}
