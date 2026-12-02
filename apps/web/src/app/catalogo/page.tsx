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
    <main className="w-full">
      <CatalogoView
        plantillas={PLANTILLAS}
        estadoInicial={estadoDeParam(params.estado)}
        filtrosIniciales={filtrosDeParams(params)}
      />
    </main>
  );
}
