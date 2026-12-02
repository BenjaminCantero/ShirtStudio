import type { Metadata } from "next";
import { Capabilities } from "@/components/landing/Capabilities";
import { FinalCta } from "@/components/landing/FinalCta";
import { Gallery } from "@/components/landing/Gallery";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";

export const metadata: Metadata = {
  title: "CreateShirt: diseña tu conjunto de fútbol en 3D",
  description:
    "Diseña la camiseta y el short de tu equipo en 3D: colores, dorsal, escudo y sponsors. Guarda tu diseño y expórtalo como PNG o PDF.",
};

export default function HomePage() {
  return (
    <main>
      <Hero />
      <Capabilities />
      <HowItWorks />
      <Gallery />
      <FinalCta />
    </main>
  );
}
