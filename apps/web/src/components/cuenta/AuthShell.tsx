import type { ReactNode } from "react";
import { KitStage } from "@/components/kit/KitStage";
import { Atmosfera, ChipHud, TarjetaAuth } from "./Atmosfera";

/** Layout de auth: formulario + columna de marca con visor de kit (solo lg+). */
export function AuthShell({ hud, children }: { hud: string; children: ReactNode }) {
  return (
    <Atmosfera className="min-h-[calc(100dvh-var(--nav-h))]">
      <main className="mx-auto grid min-h-[calc(100dvh-var(--nav-h))] w-full max-w-7xl items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="mx-auto w-full max-w-md lg:mx-0 lg:justify-self-end">
          <div className="mb-5">
            <ChipHud>{hud}</ChipHud>
          </div>
          <TarjetaAuth>{children}</TarjetaAuth>
        </div>
        <aside className="hidden lg:block" aria-label="Sobre CreateShirt">
          <h2 className="text-on-surface mb-3 max-w-md text-4xl leading-[1.05] font-black tracking-tight uppercase">
            Tu equipación, <span className="text-gradient">donde la dejaste</span>
          </h2>
          <p className="text-on-surface-variant mb-8 max-w-md text-base">
            Guarda tus conjuntos, duplícalos para la versión visitante y retómalos cuando quieras.
          </p>
          <KitStage
            label="VIEWPORT // KIT_CUENTA"
            colorCuerpo="#7c3aed"
            colorMangas="#7c3aed"
            colorVivos="#34d399"
            colorShort="#09090b"
            patron="franjas"
            numero="10"
            nombre="Capitán"
            hotspots={false}
            stageClassName="h-[360px]"
            className="max-w-lg"
          />
        </aside>
      </main>
    </Atmosfera>
  );
}
