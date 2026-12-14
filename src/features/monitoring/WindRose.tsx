import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { CARDINAL_LIST, CARDINAL_NAMES, cardinal } from '@/lib/weather-data';

/** Rumo do vento com rosa dos ventos de 16 pontos ao passar o mouse. */
export function WindDirection({ deg }: { deg: number }) {
  const code = cardinal(deg);
  return <HoverCard openDelay={100}>
    <HoverCardTrigger asChild><button type="button" className="cursor-help underline decoration-dotted underline-offset-4">{code}</button></HoverCardTrigger>
    <HoverCardContent className="w-64 text-center">
      <p className="font-display text-sm font-medium">{code} · {CARDINAL_NAMES[code]}</p>
      <p className="mb-2 text-xs text-muted-foreground">Vento vindo de {Math.round(deg)}°</p>
      <WindRose deg={deg}/>
    </HoverCardContent>
  </HoverCard>;
}

function WindRose({ deg }: { deg: number }) {
  const c = 110, r = 78;
  return <svg viewBox="0 0 220 220" className="mx-auto h-52 w-52" role="img" aria-label={`Rosa dos ventos apontando ${CARDINAL_NAMES[cardinal(deg)]}`}>
    <circle cx={c} cy={c} r={r} fill="none" stroke="var(--border)"/>
    <circle cx={c} cy={c} r={r * 0.55} fill="none" stroke="var(--border)" strokeDasharray="2 3"/>
    {CARDINAL_LIST.map((name, i) => {
      const a = (i * 22.5 - 90) * Math.PI / 180; const main = i % 4 === 0; const mid = i % 2 === 0;
      const len = main ? r : mid ? r * 0.72 : r * 0.5;
      const lx = c + Math.cos(a) * (r + 16), ly = c + Math.sin(a) * (r + 16);
      const active = name === cardinal(deg);
      return <g key={name}>
        <line x1={c} y1={c} x2={c + Math.cos(a) * len} y2={c + Math.sin(a) * len} stroke={main ? 'var(--muted-foreground)' : 'var(--border)'} strokeWidth={main ? 1.4 : 1}/>
        <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize={main ? 12 : mid ? 9.5 : 8} fontWeight={main || active ? 700 : 400} fill={active ? 'var(--purple)' : main ? 'var(--foreground)' : 'var(--muted-foreground)'}>{name}</text>
      </g>;
    })}
    <g transform={`rotate(${deg} ${c} ${c})`}>
      <polygon points={`${c},${c - r + 6} ${c - 7},${c} ${c + 7},${c}`} fill="var(--purple)"/>
      <polygon points={`${c},${c + r * 0.45} ${c - 5},${c} ${c + 5},${c}`} fill="var(--muted-foreground)" opacity={0.5}/>
    </g>
    <circle cx={c} cy={c} r={4} fill="var(--foreground)"/>
  </svg>;
}
