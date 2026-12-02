export interface MarqueeProps {
  items: string[];
  className?: string;
  /** Texto accesible; la cinta en sí es decorativa. */
  label?: string;
}

/** Cinta infinita CSS. Se pausa en hover y con prefers-reduced-motion. */
export function Marquee({ items, className, label }: MarqueeProps) {
  const row = (hidden: boolean) => (
    <ul
      className="flex shrink-0 items-center gap-8 pr-8"
      aria-hidden={hidden || undefined}
    >
      {items.map((t) => (
        <li key={t} className="flex items-center gap-8 whitespace-nowrap">
          <span>{t}</span>
          <span className="bg-primary/60 h-1 w-1 rotate-45" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
  return (
    <div
      role="group"
      aria-label={label}
      className={`marquee overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)] ${className ?? ""}`}
    >
      <div className="animate-marquee flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
