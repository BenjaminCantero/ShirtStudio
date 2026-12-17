import { Reveal } from "@/components/motion/Reveal";
import { LinkButton } from "@/components/ui/LinkButton";
import { MonoLabel } from "@/components/ui/MonoLabel";
import { Orb } from "@/components/ui/Orb";
import { HeroViewer } from "./HeroViewer";

const DATOS = [
  {
    k: "Prendas",
    v: "2",
    t: "Camiseta y short, diseñados como un solo conjunto.",
    c: "text-on-surface",
  },
  { k: "Patrones", v: "4", t: "Sólido, franjas, banda y hexágonos.", c: "text-primary" },
  { k: "Cuellos", v: "3", t: "Redondo, en V y polo, con manga corta o larga.", c: "text-tertiary" },
  {
    k: "Exportar",
    v: "PNG·PDF",
    t: "Guarda en Mis diseños y descarga cuando quieras.",
    c: "text-on-surface",
  },
];

export function Hero() {
  return (
    <section
      aria-labelledby="hero-titulo"
      className="relative overflow-hidden px-4 pb-16 pt-10 sm:px-6 lg:px-8 lg:pb-24 lg:pt-16"
    >
      <div className="bg-dots absolute inset-0" aria-hidden="true" />
      <div className="bg-grain absolute inset-0" aria-hidden="true" />
      <Orb tone="primary" className="left-[8%] top-0 h-[360px] w-[720px] -translate-y-1/3" />
      <Orb tone="tertiary" className="bottom-[22%] right-[-10%] h-[300px] w-[420px]" />

      <div className="relative mx-auto max-w-7xl">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
          <div className="max-w-xl">
            <div className="bg-surface-high border-outline-variant animate-rise inline-flex items-center gap-2.5 rounded-full border px-3 py-1.5 shadow-inner">
              <span className="bg-tertiary h-2 w-2 animate-pulse rounded-full" aria-hidden="true" />
              <MonoLabel className="tracking-widest">Editor 3D // camiseta + short</MonoLabel>
            </div>
            <h1
              id="hero-titulo"
              className="animate-rise mt-6 text-4xl font-black uppercase leading-[1.05] tracking-tight [animation-delay:120ms] sm:text-6xl xl:text-7xl"
            >
              Diseña tu
              <span className="text-gradient block drop-shadow-[0_0_35px_rgba(167,139,250,0.4)]">
                equipación
              </span>
              <span className="block">en 3D</span>
            </h1>
            <p className="text-on-surface-variant animate-rise mt-6 max-w-lg text-base leading-relaxed [animation-delay:240ms] sm:text-lg">
              Parte de una plantilla de fútbol, gira el conjunto y cambia colores, patrón, dorsal,
              escudo y sponsors. Guárdalo y expórtalo como PNG o PDF.
            </p>
            <div className="animate-rise mt-8 flex flex-wrap items-center gap-4 [animation-delay:360ms]">
              <LinkButton href="/editor?model=conjunto-clasico" variant="glow" size="lg">
                Abrir el editor
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </LinkButton>
              <LinkButton
                href="/catalogo"
                variant="secondary"
                size="lg"
                className="backdrop-blur-md"
              >
                Ver plantillas
              </LinkButton>
            </div>
          </div>

          <div className="animate-rise [animation-delay:300ms]">
            <HeroViewer />
          </div>
        </div>

        <ul className="mt-16 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {DATOS.map((d, i) => (
            <Reveal as="li" key={d.k} delay={i * 90}>
              <div className="bg-surface border-outline-variant hover:bg-surface-high flex h-full flex-col rounded-2xl border p-4 transition-colors sm:p-6">
                <MonoLabel className="mb-2 tracking-wider">{d.k}</MonoLabel>
                <div className={`text-3xl font-black tracking-tight sm:text-4xl ${d.c}`}>{d.v}</div>
                <p className="text-on-surface-variant mt-2 text-xs">{d.t}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
