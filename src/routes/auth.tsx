import { useEffect, useState } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { ArrowRight, ArrowDown, Eye, EyeOff, Mail, LockKeyhole, ShieldCheck, Activity, ChartNoAxesCombined, ThermometerSun, Target, FileChartColumn, Leaf } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Wordmark } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import solarEntry from '@/assets/solar-entry.jpg';
export const Route = createFileRoute('/auth')({
 head:()=>({meta:[{title:'Entrar — GERAIF Monitoramento Fotovoltaico'},{name:'description',content:'Acesse a plataforma GERAIF de monitoramento e eficiência energética fotovoltaica.'},{property:'og:title',content:'Entrar — GERAIF'},{property:'og:description',content:'Transformando dados em energia inteligente. Monitoramento e eficiência energética fotovoltaica.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:AuthPage,
});
function AuthPage(){
 const navigate=useNavigate();
 const [mode,setMode]=useState<'login'|'setup'>('login');
 const [noAdmin,setNoAdmin]=useState(false);
 const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [name,setName]=useState('');
 const [show,setShow]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 useEffect(()=>{
  try{localStorage.removeItem('geraif-remembered-email');}catch{}
  supabase.auth.getUser().then(({data})=>{if(data.user)navigate({to:'/visao-geral'});});
  supabase.rpc('admin_exists').then(({data})=>setNoAdmin(data===false));
 },[navigate]);
 async function forgot(){
  if(!email){setError('Digite seu e-mail acima e clique novamente em "Esqueceu a senha?".');return;}
  setBusy(true);setError('');
  const {error:failure}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:`${window.location.origin}/reset-password`});
  setBusy(false);
  if(failure){setError('Não foi possível enviar o e-mail de recuperação. Tente novamente.');return;}
  toast.success('Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha.');
 }
 async function submit(e:React.FormEvent){
  e.preventDefault();setBusy(true);setError('');
  try{
   if(mode==='login'){
    const {error:failure}=await supabase.auth.signInWithPassword({email,password});
    if(failure){setError('E-mail ou senha incorretos. Verifique também a confirmação do seu e-mail.');return;}
    navigate({to:'/visao-geral'});
   }else{
    const {data,error:failure}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin,data:{full_name:name}}});
    if(failure){setError('Não foi possível criar a conta. Verifique seus dados e tente novamente.');return;}
    if(data.session)navigate({to:'/visao-geral'});else{toast.success('Confirme sua conta pelo link enviado ao e-mail.');setMode('login');}
   }
  }catch{setError('Não foi possível conectar. Tente novamente em instantes.');}finally{setBusy(false);}
 }
  return <div className="entry-page bg-background">
   <div className="relative isolate flex min-h-svh flex-col overflow-hidden">
   <img src={solarEntry} width={1920} height={1088} alt="Painéis fotovoltaicos ao pôr do sol" className="entry-photo absolute inset-0 -z-20 h-full w-full object-cover"/>
   <div className="entry-shade pointer-events-none absolute inset-0 -z-10"/>
   <header className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-6 py-6 md:px-12"><Wordmark/><span className="flex items-center gap-2 text-[11px] text-foreground/70"><span className="h-1.5 w-1.5 rounded-full bg-gen"/>Laboratório GERA · IFES Campus Serra</span></header>
   <main className="entry-main mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-12 px-6 pb-14 pt-6 md:px-12 lg:grid-cols-[1fr_minmax(360px,420px)] lg:gap-24">
    <div className="entry-intro max-w-2xl"><div className="mb-7 flex items-center gap-3 text-xs tracking-[0.14em] text-data"><span className="h-px w-9 bg-data"/>MONITORAMENTO FOTOVOLTAICO</div>
      <h1 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">Transformando dados em energia inteligente.</h1>
     <p className="mt-6 max-w-md text-sm leading-7 text-foreground/75">Plataforma de monitoramento e análise da usina fotovoltaica do IFES, desenvolvida no Laboratório GERA.</p>
      <Button asChild variant="ghost" className="mt-8 h-auto gap-3 px-0 text-foreground/70 hover:bg-transparent hover:text-foreground"><a href="#sobre">Conheça o GERAIF<ArrowDown className="h-4 w-4"/></a></Button>
    </div>
     <section className="entry-form w-full max-w-md justify-self-center rounded-xl border border-foreground/10 px-6 py-8 shadow-2xl backdrop-blur-xl sm:px-8 lg:justify-self-end lg:self-center" aria-labelledby="entry-title">
     <h2 id="entry-title" className="font-display text-2xl font-semibold">{mode==='login'?'Entrar na plataforma':'Primeiro acesso.'}</h2><p className="mb-7 mt-2 text-xs leading-6 text-muted-foreground">{mode==='login'?'Entre para acompanhar a geração da usina.':'Crie a conta de administrador da plataforma.'}</p>
     <form onSubmit={submit} className="space-y-5">
      {mode==='setup'&&<label className="entry-label">Nome completo<input required autoComplete="name" className="entry-input" value={name} onChange={e=>setName(e.target.value)}/></label>}
      <label className="entry-label" htmlFor="email">E-mail<span className="relative block"><Mail className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground"/><input id="email" required type="email" autoComplete="email" placeholder="seu.email@exemplo.com" className="entry-input entry-email" value={email} onChange={e=>setEmail(e.target.value)}/></span></label>
      <label className="entry-label" htmlFor="password">Senha<span className="relative block"><LockKeyhole className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground"/><input id="password" required type={show?'text':'password'} minLength={mode==='setup'?8:undefined} autoComplete={mode==='login'?'current-password':'new-password'} placeholder="Sua senha" className="entry-input entry-password" value={password} onChange={e=>setPassword(e.target.value)}/><Button type="button" size="icon" variant="ghost" className="absolute right-1 top-1" aria-label={show?'Ocultar senha':'Mostrar senha'} onClick={()=>setShow(v=>!v)}>{show?<EyeOff/>:<Eye/>}</Button></span></label>
      {mode==='login'&&<div className="-mt-2 text-right"><Button type="button" variant="link" className="h-auto p-0 text-xs" onClick={forgot}>Esqueceu a senha?</Button></div>}
      {error&&<p role="alert" className="text-xs leading-5 text-crit">{error}</p>}
      <Button disabled={busy} className="shine h-12 w-full bg-sun text-sm font-semibold">{busy?'Aguarde…':mode==='login'?'Entrar na plataforma':'Criar conta'}<ArrowRight className="ml-auto"/></Button>
     </form>
     <div className="mt-6 flex items-center justify-center gap-2 border-t border-border pt-5 text-[11px] text-muted-foreground"><ShieldCheck className="h-4 w-4 text-gen"/>Acesso por convite do administrador</div>
     {noAdmin&&mode==='login'&&<Button variant="link" className="mt-2 h-auto w-full whitespace-normal text-xs" onClick={()=>setMode('setup')}>Primeiro acesso? Criar administrador</Button>}
     {mode==='setup'&&<Button variant="link" className="mt-2 w-full text-xs" onClick={()=>setMode('login')}>Voltar para entrar</Button>}
    </section>
   </main>
    </div>
    <section id="sobre" aria-labelledby="about-title" className="scroll-mt-6 border-t border-border bg-background px-6 py-14 md:px-12 md:py-20">
     <div className="mx-auto max-w-[1200px]">
      <div className="max-w-2xl">
       <div>
        <span className="mb-5 flex items-center gap-3 text-xs font-semibold text-gen"><span aria-hidden="true" className="h-px w-8 bg-gen"/>SOBRE O GERAIF</span>
        <h2 id="about-title" className="max-w-xl font-display text-3xl font-semibold leading-snug sm:text-4xl">Compreender a geração fotovoltaica por meio de dados.</h2>
       </div>
       <p className="mt-6 text-sm leading-7 text-foreground/75">O GERAIF reúne informações de geração, inversores, medições elétricas e condições meteorológicas da usina para apoiar análises de desempenho e de eficiência energética.</p>
      </div>
      <div className="mt-10 grid gap-5 md:mt-12 md:grid-cols-3">
       {[{I:Activity,c:'text-data',t:'Monitoramento da usina',d:'Acompanhamento da geração fotovoltaica, das medições disponíveis e do histórico operacional.'},{I:ChartNoAxesCombined,c:'text-irr',t:'Desempenho e análise energética',d:'Indicadores, comparação entre períodos e apoio à investigação de possíveis desvios de desempenho.'},{I:ThermometerSun,c:'text-gen',t:'Condições ambientais',d:'Dados meteorológicos para interpretar o comportamento da geração e contextualizar as análises.'},{I:Target,c:'text-irr',t:'Metas e geração esperada',d:'Comparação da energia gerada com as metas do período e a geração esperada a partir das condições meteorológicas.'},{I:FileChartColumn,c:'text-data',t:'Histórico e relatórios',d:'Consulta dos registros da usina e exportação de medições para apoiar estudos e acompanhar a evolução dos resultados.'},{I:Leaf,c:'text-gen',t:'Contribuições ambientais',d:'Estimativas de CO₂ evitado e equivalências ambientais calculadas a partir da energia gerada pela usina.'}].map(({I,c,t,d})=><div key={t} className="rounded-lg border border-border/40 bg-card/50 p-6 md:p-7">
        <div className="mb-5"><I aria-hidden="true" className={`h-6 w-6 shrink-0 ${c}`}/></div>
        <h3 className="max-w-xs font-display text-base font-semibold leading-6">{t}</h3>
        <p className="mt-3 max-w-sm text-sm leading-7 text-muted-foreground">{d}</p>
       </div>)}
      </div>
     </div>
    </section>
 </div>;
}
