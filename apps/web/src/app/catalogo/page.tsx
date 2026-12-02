import type { Metadata } from "next";
import { CatalogoView } from "@/components/catalogo/CatalogoView";
import { estadoDeParam, filtrosDeParams } from "@/components/catalogo/filtros";
import { PLANTILLAS } from "@/lib/plantillas";

export const metadata: Metadata = {
  title: "Plantillas",
  description:
    "Plantillas base de fútbol: conjunto, camiseta y short. Elige una y personalízala en el editor.",
};

export default async function CatalogoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <CatalogoView
        plantillas={PLANTILLAS}
        estadoInicial={estadoDeParam(params.estado)}
        filtrosIniciales={filtrosDeParams(params)}
      />
    </main>
  );
}
