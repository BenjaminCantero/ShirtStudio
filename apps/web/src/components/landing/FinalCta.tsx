import { KitPreview } from "@/components/kit/KitPreview";
import { Reveal } from "@/components/motion/Reveal";
import { LinkButton } from "@/components/ui/LinkButton";
import { MonoLabel } from "@/components/ui/MonoLabel";
import { Orb } from "@/components/ui/Orb";

const PUNTOS = ["Guarda en Mis diseños", "Exporta PNG y PDF", "Escudo y sponsors en SVG o PNG"];

export function FinalCta() {
  return (
    <section
      aria-labelledby="cta-final"
      className="relative overflow-hidden px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
    >
      <Orb tone="primary" className="bottom-0 right-1/4 h-72 w-[520px]" />
      <Orb tone="tertiary" className="-left-24 top-0 h-64 w-72" />
      <Reveal>
        <div className="bg-surface border-outline-variant gradient-border relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-12 overflow-hidden rounded-3xl border p-8 shadow-2xl sm:p-14 lg:flex-row lg:items-center lg:p-16">
          <div className="bg-dots absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="relative max-w-xl space-y-6">
            <div className="bg-surface-high border-outline-variant inline-flex items-center gap-2 rounded-full border px-3 py-1">
              <span className="bg-tertiary h-2 w-2 animate-pulse rounded-full" aria-hidden="true" />
              <MonoLabel className="text-tertiary tracking-wider">Editor disponible</MonoLabel>
            </div>
            <h2
              id="cta-final"
              className="text-3xl font-black uppercase leading-[1.05] tracking-tight sm:text-5xl"
            >
              Tu equipo merece una camiseta <span className="text-gradient">con identidad</span>
            </h2>
            <p className="text-on-surface-variant text-base leading-relaxed">
              Abre el editor con una plantilla lista y ajusta cada detalle del conjunto, de los
              colores al dorsal.
            </p>
            <ul className="text-on-surface-variant flex flex-wrap gap-x-5 gap-y-2 font-mono text-xs">
              {PUNTOS.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <svg
                    viewBox="0 0 24 24"
                    className="text-primary h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                  {t}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-4 pt-2">
              <LinkButton href="/editor?model=conjunto-clasico" variant="glow" size="lg">
                Empezar a diseñar
              </LinkButton>
              <LinkButton href="/catalogo" variant="secondary" size="lg">
                Explorar plantillas
              </LinkButton>
            </div>
          </div>
          <div className="relative hidden h-72 w-72 shrink-0 lg:block xl:w-96" aria-hidden="true">
            <div className="animate-float absolute left-0 top-0 -rotate-6">
              <KitPreview
                className="h-64 w-auto"
                colorCuerpo="#a78bfa"
                colorMangas="#a78bfa"
                colorVivos="#34d399"
                numero="10"
                nombre="Capitán"
              />
            </div>
            <div className="animate-float absolute right-0 top-8 rotate-6 [animation-delay:-3s]">
              <KitPreview
                className="h-64 w-auto opacity-90"
                vista="espalda"
                colorCuerpo="#fafafa"
                colorMangas="#09090b"
                colorVivos="#09090b"
                patron="franjas"
                numero="9"
                nombre="Goleador"
              />
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
