"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { BottomSheet } from "./BottomSheet";
import { EditorToolbar } from "./EditorToolbar";
import { LayersPanel } from "./LayersPanel";
import { PropertiesPanel } from "./PropertiesPanel";

interface EditorWorkspaceProps {
  modelSlug?: string;
  designId?: string;
  children: ReactNode;
}

export function EditorWorkspace({ modelSlug, designId, children }: EditorWorkspaceProps) {
  const hasContext = Boolean(modelSlug || designId);

  if (!hasContext) {
    return (
      <div className="editor-empty bg-neutral-0 flex min-h-screen flex-col items-center justify-center p-6 text-center dark:bg-neutral-950">
        <div className="max-w-md">
          <div className="bg-accent-50 dark:bg-accent-50/20 mb-6 rounded-xl border border-neutral-200 p-6 dark:border-neutral-800">
            <h2 className="mb-2 text-lg font-semibold text-neutral-900 dark:text-neutral-50">
              Elige un modelo para empezar
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Selecciona una camiseta del catálogo para personalizarla en el editor 3D.
            </p>
          </div>
          <Link
            href="/catalogo"
            className="text-neutral-0 bg-accent-600 hover:bg-accent-700 rounded-xl px-4 py-2 text-sm font-medium"
          >
            Ir al catálogo
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="editor-shell bg-neutral-0 flex h-screen flex-col dark:bg-neutral-950">
      <EditorToolbar
        modelSlug={modelSlug}
        designId={designId}
        onSave={() => {}}
        onFinish={() => {}}
        savedState="saved"
      />
      <div className="flex-1 overflow-hidden">
        <div className="hidden h-full lg:flex">
          <div className="flex-1 overflow-auto">{children}</div>
          <div className="flex w-80 flex-col border-l border-neutral-200 dark:border-neutral-800">
            <LayersPanel onLayerSelect={() => {}} />
            <PropertiesPanel layerId="dorsal" />
          </div>
        </div>
        <div className="flex h-full flex-col lg:hidden">
          <div className="flex-1 overflow-auto">{children}</div>
          <BottomSheet open onClose={() => {}}>
            <LayersPanel onLayerSelect={() => {}} />
            <PropertiesPanel layerId="dorsal" />
          </BottomSheet>
        </div>
      </div>
    </div>
  );
}
