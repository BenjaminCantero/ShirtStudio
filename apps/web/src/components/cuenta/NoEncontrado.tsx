import { KitPreview } from "@/components/kit/KitPreview";
import { LinkButton } from "@/components/ui/LinkButton";
import { Atmosfera, ChipHud } from "./Atmosfera";

/** 404: el kit quedó "fuera de juego". */
export function NoEncontrado() {
  return (
    <Atmosfera className="min-h-[calc(100dvh-var(--nav-h))]">
      <main className="mx-auto grid min-h-[calc(100dvh-var(--nav-h))] w-full max-w-5xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:px-8">
        <div className="order-2 md:order-1">
          <ChipHud tone="primary">Error 404 // fuera de juego</ChipHud>
          <p
            className="text-gradient mt-5 text-8xl font-black leading-none tracking-tight sm:text-9xl"
            aria-hidden="true"
          >
            404
          </p>
          <h1 className="text-on-surface mt-4 text-3xl font-black uppercase leading-[1.05] tracking-tight sm:text-4xl">
            Página no encontrada
          </h1>
          <p className="text-on-surface-variant mt-3 max-w-md text-base">
            El árbitro levantó la bandera: esta dirección no existe o se movió. Vuelve a las
            plantillas y retoma la jugada.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <LinkButton href="/catalogo" variant="glow" size="lg">
              Ver plantillas
            </LinkButton>
            <LinkButton href="/" variant="secondary" size="lg">
              Ir al inicio
            </LinkButton>
          </div>
        </div>
        <div className="order-1 flex justify-center md:order-2" aria-hidden="true">
          <div className="relative">
            <div className="bg-primary/20 absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[90px]" />
            <div className="animate-float relative">
              <KitPreview
                className="h-64 w-auto -rotate-[14deg] sm:h-80"
                colorCuerpo="#7c3aed"
                colorMangas="#7c3aed"
                colorVivos="#34d399"
                numero="4"
                nombre="Offside"
                mostrarShort={false}
              />
            </div>
            <svg
              viewBox="0 0 48 64"
              className="absolute -right-4 bottom-2 h-20 w-14 sm:h-24 sm:w-16"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10 62V4" stroke="#a1a1aa" strokeWidth="3" />
              <path d="M10 6h30l-8 10 8 10H10z" fill="#fbbf24" stroke="#fbbf24" strokeWidth="2" />
            </svg>
          </div>
        </div>
      </main>
    </Atmosfera>
  );
}
