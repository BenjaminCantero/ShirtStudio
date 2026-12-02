import type { Metadata } from "next";
import { Capabilities } from "@/components/landing/Capabilities";
import { FinalCta } from "@/components/landing/FinalCta";
import { Gallery } from "@/components/landing/Gallery";
import { Hero } from "@/components/landing/Hero";
import { Marquee } from "@/components/motion/Marquee";
import { HowItWorks } from "@/components/landing/HowItWorks";

export const metadata: Metadata = {
  title: "CreateShirt: diseña tu conjunto de fútbol en 3D",
  description:
    "Diseña la camiseta y el short de tu equipo en 3D: colores, dorsal, escudo y sponsors. Guarda tu diseño y expórtalo como PNG o PDF.",
};

const MARQUEE = [
  "Camiseta",
  "Short",
  "Patrón sólido",
  "Franjas",
  "Banda",
  "Hexágonos",
  "Cuello redondo",
  "Cuello en V",
  "Cuello polo",
  "Manga corta",
  "Manga larga",
  "Dorsal",
  "Escudo",
  "Sponsor",
];

export default function HomePage() {
  return (
    <main>
      <Hero />
      <div className="border-outline-variant bg-surface-lowest border-y py-4">
        <Marquee
          label="Opciones del editor"
          className="text-on-surface-variant font-mono text-xs tracking-[0.14em] uppercase"
          items={MARQUEE}
        />
      </div>
      <Capabilities />
      <HowItWorks />
      <Gallery />
      <FinalCta />
    </main>
  );
}
