import symbol from "@/assets/geraif-logo-symbol.png";
// Logo artwork is transparent PNG cut from the official logo; keep object-contain to avoid cropping.
import lettering from "@/assets/geraif-logo-text.png";
import full from "@/assets/geraif-logo-full.png";


export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <img src={symbol} alt="" aria-hidden="true" width={728} height={727} className={`${className} object-contain`} />
  );
}

/** GERAIF lettering from the official logo. Height follows the font size of the parent. */
export function BrandName({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center align-middle ${className}`}>
      <img src={lettering} alt="GERAIF" width={1027} height={294} className="h-[1em] w-auto object-contain" />
    </span>
  );
}

export function LogoFull({ className = "h-40" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center ${className}`}>
      <img src={full} alt="GERAIF" width={1027} height={967} className="h-full w-auto object-contain" />
    </span>
  );
}

export function Wordmark({ sub = false }: { sub?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <img src={symbol} alt="" aria-hidden="true" width={728} height={727} className="h-11 w-11 object-contain" />
      <div className="leading-none">
        <img src={lettering} alt="GERAIF" width={1027} height={294} className="h-7 w-auto object-contain" />
        {sub && <div className="mt-1 text-[9px] uppercase tracking-[0.18em] text-muted-foreground">IFES · Campus Serra</div>}
      </div>
    </div>
  );
}
