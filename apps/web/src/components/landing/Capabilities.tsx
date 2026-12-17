import type { ReactNode } from "react";
import { KitPreview } from "@/components/kit/KitPreview";
import { Reveal } from "@/components/motion/Reveal";
import { MonoLabel } from "@/components/ui/MonoLabel";
import { Orb } from "@/components/ui/Orb";
import { SectionHeader } from "@/components/ui/SectionHeader";

function Icon({ tone, children }: { tone: "primary" | "tertiary"; children: ReactNode }) {
  return (
    <div
      className={`bg-surface-high border-outline-variant flex h-12 w-12 items-center justify-center rounded-2xl border shadow-inner ${
        tone === "primary" ? "text-primary" : "text-tertiary"
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {children}
      </svg>
    </div>
  );
}

function Card({
  className,
  icon,
  title,
  text,
  featured,
  glow,
  children,
}: {
  className?: string;
  icon: ReactNode;
  title: string;
  text: string;
  featured?: boolean;
  glow?: "primary" | "tertiary";
  children: ReactNode;
}) {
  return (
    <article
      className={`bg-surface border-outline-variant card-lift group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border p-6 sm:p-8 ${featured ? "gradient-border" : ""}`}
    >
      {glow && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute h-64 w-64 rounded-full blur-3xl transition-opacity duration-500 ${
            glow === "primary"
              ? "bg-primary/10 group-hover:bg-primary/20 -right-16 -top-16"
              : "bg-tertiary/10 group-hover:bg-tertiary/20 -bottom-16 -left-16"
          }`}
        />
      )}
      <div className={`relative space-y-4 ${className ?? ""}`}>
        {icon}
        <h3 className="text-on-surface text-xl font-bold uppercase tracking-tight sm:text-2xl">
          {title}
        </h3>
        <p className="text-on-surface-variant max-w-lg text-sm leading-relaxed">{text}</p>
      </div>
      <div className="relative mt-8">{children}</div>
    </article>
  );
}

function Orbita() {
  return (
    <div className="bg-surface-lowest border-outline-variant relative flex h-56 items-center justify-between gap-4 overflow-hidden rounded-2xl border p-5 shadow-inner">
      <ul className="text-on-surface-variant relative z-10 flex flex-col gap-2 font-mono text-xs">
        <li className="flex items-center gap-2">
          <span className="bg-tertiary h-2 w-2 rounded-full" aria-hidden="true" />
          Vistas: frente, espalda, 3/4
        </li>
        <li className="flex items-center gap-2">
          <span className="bg-primary h-2 w-2 rounded-full" aria-hidden="true" />
          Giro libre con arrastre
        </li>
        <li className="flex items-center gap-2">
          <span className="bg-on-surface h-2 w-2 rounded-full" aria-hidden="true" />
          Cuello: redondo, V, polo
        </li>
      </ul>
      <div className="relative -mr-2 h-44 w-44 shrink-0 sm:h-48 sm:w-48" aria-hidden="true">
        <svg
          viewBox="0 0 160 160"
          className="animate-orbit text-primary/40 absolute inset-0 h-full w-full -rotate-12"
          fill="none"
        >
          <circle
            cx="80"
            cy="80"
            r="70"
            stroke="currentColor"
            strokeDasharray="4 4"
            strokeWidth="1.5"
          />
          <ellipse cx="80" cy="80" rx="70" ry="28" stroke="currentColor" strokeWidth="1.5" />
          <ellipse cx="80" cy="80" rx="28" ry="70" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="150" cy="80" r="5" fill="var(--color-primary)" />
          <circle cx="80" cy="10" r="4" fill="var(--color-tertiary)" />
        </svg>
        <div className="animate-float absolute inset-0 flex items-center justify-center">
          <KitPreview
            mostrarShort={false}
            className="h-20 w-auto"
            title="Camiseta rotando dentro de una órbita"
          />
        </div>
      </div>
    </div>
  );
}

function Dorsales() {
  return (
    <div
      className="bg-surface-lowest border-outline-variant flex flex-col gap-2.5 rounded-2xl border p-4 font-black shadow-inner"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between text-2xl uppercase tracking-widest">
        <span className="animate-shimmer bg-[linear-gradient(90deg,var(--color-on-surface)_35%,var(--color-primary)_50%,var(--color-on-surface)_65%)] bg-[length:200%_100%] bg-clip-text text-transparent">
          CAPITÁN
        </span>
        <span className="text-primary font-mono text-xl">#10</span>
      </div>
      <div className="text-on-surface-variant flex items-center justify-between font-serif text-2xl italic tracking-tighter">
        <span>Goleador</span>
        <span className="text-tertiary font-mono text-xl not-italic">#9</span>
      </div>
      <div className="text-primary-fixed flex items-center justify-between font-mono text-xl font-bold tracking-normal">
        <span>ARQUERO</span>
        <span className="text-on-surface text-xl">#1</span>
      </div>
    </div>
  );
}

function Logos() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      <div className="bg-surface-lowest border-outline-variant flex items-center gap-4 rounded-2xl border p-4 shadow-inner">
        <div className="bg-surface-highest text-primary flex h-12 w-12 shrink-0 items-center justify-center rounded-xl">
          <svg viewBox="0 0 48 56" className="h-8 w-7" fill="none">
            <path
              d="M24 3 L44 10 V28 C44 40 34 49 24 53 C14 49 4 40 4 28 V10 Z"
              stroke="currentColor"
              strokeWidth="2.5"
            />
            <path
              d="M24 16 L28 26 H38 L30 32 L33 42 L24 36 L15 42 L18 32 L10 26 H20 Z"
              fill="currentColor"
              opacity="0.45"
            />
          </svg>
        </div>
        <div className="min-w-0">
          <div className="text-on-surface truncate font-mono text-xs font-semibold">
            escudo_club.svg
          </div>
          <div className="text-tertiary font-mono text-[11px]">Colocado: pecho izquierdo</div>
        </div>
      </div>
      <div className="border-outline-strong text-on-surface-variant relative flex items-center justify-center gap-3 rounded-2xl border border-dashed py-4 font-mono text-[11px] uppercase tracking-[0.08em]">
        <span className="relative flex h-2.5 w-2.5">
          <span className="bg-primary/40 absolute inset-0 animate-ping rounded-full" />
          <span className="bg-primary relative h-2.5 w-2.5 rounded-full" />
        </span>
        Suelta un sponsor .svg o .png
      </div>
    </div>
  );
}

const SALIDAS = [
  { k: "Guardar", v: "Mis diseños", c: "text-on-surface" },
  { k: "Exportar", v: "Imagen PNG", c: "text-tertiary" },
  { k: "Exportar", v: "Documento PDF", c: "text-primary" },
];

function Salidas() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-hidden="true">
      {SALIDAS.map((s) => (
        <div
          key={s.v}
          className="bg-surface-lowest border-outline-variant hover:border-outline rounded-xl border p-4 shadow-inner transition-colors"
        >
          <MonoLabel className="mb-1 block">{s.k}</MonoLabel>
          <span className={`text-sm font-bold ${s.c}`}>{s.v}</span>
        </div>
      ))}
    </div>
  );
}

export function Capabilities() {
  return (
    <section
      aria-labelledby="cap-titulo"
      className="bg-surface-lowest border-outline-variant relative overflow-hidden border-y px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
    >
      <Orb tone="primary" className="-left-40 top-1/3 h-96 w-96" />
      <div className="relative mx-auto max-w-7xl">
        <Reveal>
          <SectionHeader
            size="lg"
            label="Capacidades del editor"
            title="Un estudio para tu conjunto"
            description="Todo el diseño de la camiseta y el short en un solo lugar, sin salir del navegador."
          />
        </Reveal>
        <div className="mt-12 grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <Card
              featured
              glow="primary"
              icon={
                <Icon tone="primary">
                  <path d="M12 3 3 8v8l9 5 9-5V8l-9-5Z" />
                  <path d="m3 8 9 5 9-5M12 13v8" />
                </Icon>
              }
              title="Editor 3D con giro 360°"
              text="Gira el conjunto, mira cada ángulo y cambia colores y patrones directamente sobre el modelo."
            >
              <Orbita />
            </Card>
          </Reveal>
          <Reveal delay={100} className="lg:col-span-5">
            <Card
              icon={
                <Icon tone="tertiary">
                  <path d="M4 7V5h16v2M12 5v14M9 19h6" />
                </Icon>
              }
              title="Dorsales y tipografías"
              text="Número y nombre en la espalda, con el estilo de letra que prefieras."
            >
              <Dorsales />
            </Card>
          </Reveal>
          <Reveal className="lg:col-span-5">
            <Card
              icon={
                <Icon tone="primary">
                  <path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4" />
                </Icon>
              }
              title="Escudos y sponsors"
              text="Sube el escudo de tu club o el logo de un patrocinador en SVG o PNG y colócalo sobre la camiseta."
            >
              <Logos />
            </Card>
          </Reveal>
          <Reveal delay={100} className="lg:col-span-7">
            <Card
              featured
              glow="tertiary"
              icon={
                <Icon tone="tertiary">
                  <path d="M5 4h11l3 3v13H5V4Z" />
                  <path d="M8 4v5h7V4M8 20v-6h8v6" />
                </Icon>
              }
              title="Guardar y exportar"
              text="Guarda cada versión en Mis diseños para seguir luego y descárgala como imagen o documento."
            >
              <Salidas />
            </Card>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
