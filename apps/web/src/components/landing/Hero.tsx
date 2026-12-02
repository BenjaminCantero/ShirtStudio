import { Chip } from "@/components/ui/Chip";
import { HeroViewer } from "./HeroViewer";
import { LinkButton } from "./LinkButton";

export function Hero() {
  return (
    <section aria-labelledby="hero-titulo" className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 lg:pt-20 lg:pb-24">
      <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
        <div>
          <Chip tone="tertiary">Camiseta y short de fútbol</Chip>
          <h1
            id="hero-titulo"
            className="mt-5 text-[clamp(1.75rem,8vw,3.25rem)] leading-[1.05] font-extrabold tracking-[-0.02em] uppercase"
          >
            Diseña la equipación
            <span className="from-primary to-tertiary block bg-linear-to-r bg-clip-text text-transparent">
              de tu equipo en 3D
            </span>
          </h1>
          <p className="text-on-surface-variant mt-5 max-w-xl text-base sm:text-lg">
            Elige una plantilla, gira el conjunto, cambia colores, dorsal, escudo y sponsors. Guarda tu diseño
            y exporta una imagen o un PDF.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/editor?model=conjunto-clasico">Abrir editor</LinkButton>
            <LinkButton href="/catalogo" variant="secondary">
              Ver plantillas
            </LinkButton>
          </div>
        </div>
        <HeroViewer />
      </div>
    </section>
  );
}
