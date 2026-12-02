"use client";

import { KitStage } from "@/components/kit/KitStage";
import { LinkButton } from "@/components/ui/LinkButton";
import { Modal } from "@/components/ui/Modal";
import { TIPO_LABEL, kitPropsDePlantilla, type Plantilla } from "@/lib/plantillas";

interface VistaRapidaProps {
  plantilla: Plantilla | null;
  onClose: () => void;
}

/** Modal con el visor 3D (giro) de una plantilla. */
export function VistaRapida({ plantilla: p, onClose }: VistaRapidaProps) {
  const kit = p ? kitPropsDePlantilla(p) : null;
  return (
    <Modal open={p !== null} onClose={onClose} title={p?.nombre ?? ""} size="lg">
      {p && kit && (
        <div className="flex flex-col gap-5">
          <KitStage
            {...kit}
            label={`VISTA_RAPIDA // ${TIPO_LABEL[p.tipo].toUpperCase()}`}
            hotspots={false}
            stageClassName="h-[420px] max-h-[55dvh]"
          />
          <p className="text-on-surface-variant text-sm">{p.descripcion}</p>
          <LinkButton href={`/editor?model=${p.slug}`} variant="glow" size="lg" className="w-full">
            Abrir en editor
          </LinkButton>
        </div>
      )}
    </Modal>
  );
}
