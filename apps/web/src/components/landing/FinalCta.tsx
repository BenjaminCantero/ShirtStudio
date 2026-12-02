import { LinkButton } from "./LinkButton";

export function FinalCta() {
  return (
    <section aria-labelledby="cta-final" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <div className="bg-surface border-outline-variant rounded-2xl border px-6 py-12 text-center sm:py-16">
        <h2 id="cta-final" className="mx-auto max-w-2xl text-2xl font-extrabold tracking-[-0.02em] sm:text-4xl">
          Empieza el diseño de tu conjunto
        </h2>
        <p className="text-on-surface-variant mx-auto mt-3 max-w-md text-base">
          Abre el editor con una plantilla lista y ajusta cada detalle.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <LinkButton href="/editor?model=conjunto-clasico">Abrir editor</LinkButton>
          <LinkButton href="/catalogo" variant="secondary">
            Ver plantillas
          </LinkButton>
        </div>
      </div>
    </section>
  );
}
