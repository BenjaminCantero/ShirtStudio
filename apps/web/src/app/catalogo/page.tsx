import { CatalogoGrid } from "@/components/catalogo/CatalogoGrid";
import type { ShirtModel } from "@/components/catalogo/ShirtCard";

// TODO (T03): conectar a API para obtener el catálogo de modelos.
// Mientras tanto se usa un array estático; no hay llamadas a API aún.
const MODELOS: ShirtModel[] = [
  {
    slug: "clasica-cuello-redondo",
    nombre: "Clásica cuello redondo",
    descripcion: "Camiseta clásica de algodón con cuello redondo y ajuste regular.",
    imagen: "/img/camisetas/clasica-cuello-redondo.png",
  },
  {
    slug: "oversize-cuello-redondo",
    nombre: "Oversize cuello redondo",
    descripcion: "Corte oversize y relajado, tela suave, cuello redondo.",
    imagen: "/img/camisetas/oversize-cuello-redondo.png",
  },
  {
    slug: "fit-cuello-redondo",
    nombre: "Fit cuello redondo",
    descripcion: "Ajuste entallado, corte moderno, cuello redondo clásico.",
    imagen: "/img/camisetas/fit-cuello-redondo.png",
  },
];

type Estado = "idle" | "loading" | "empty" | "error";

export const dynamic = "force-dynamic";

function estadoInicialDe(parametro: string | null): Estado {
  if (parametro === "carga") return "loading";
  if (parametro === "vacio") return "empty";
  if (parametro === "error") return "error";
  return "idle";
}

export default function CatalogoPage({ searchParams }: { searchParams: { estado?: string } }) {
  const estadoInicial = estadoInicialDe(searchParams.estado ?? null);

  return (
    <main className="min-h-screen px-4 pb-12 sm:px-6">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-50">Catálogo</h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
          Elige un modelo y personalízalo en 3D
        </p>
      </header>
      <CatalogoGrid models={MODELOS} estadoInicial={estadoInicial} />
    </main>
  );
}
