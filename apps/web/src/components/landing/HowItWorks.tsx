import { SectionHeader } from "@/components/ui/SectionHeader";

const PASOS = [
  { titulo: "Elige una plantilla", texto: "Empieza por un conjunto, una camiseta o un short de fútbol ya armado." },
  { titulo: "Personaliza", texto: "Cambia colores y patrón, añade dorsal, nombre, escudo y sponsors." },
  { titulo: "Guarda y exporta", texto: "Guarda el diseño en Mis diseños y descárgalo como PNG o PDF." },
];

export function HowItWorks() {
  return (
    <section aria-label="Cómo funciona" className="border-outline-variant border-y">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <SectionHeader title="Cómo funciona" description="Tres pasos, del primer color al archivo final." />
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {PASOS.map((p, i) => (
            <li key={p.titulo} className="bg-surface border-outline-variant flex gap-4 rounded-2xl border p-5">
              <span
                aria-hidden="true"
                className="bg-surface-highest text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-sm font-semibold"
              >
                {i + 1}
              </span>
              <div>
                <h3 className="text-base font-bold">{p.titulo}</h3>
                <p className="text-on-surface-variant mt-1 text-sm">{p.texto}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
