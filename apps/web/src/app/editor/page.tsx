"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { EditorWorkspace } from "@/components/editor/EditorWorkspace";

function EditorRoute() {
  const params = useSearchParams();
  return (
    <EditorWorkspace
      modelSlug={params.get("model") ?? undefined}
      designId={params.get("id") ?? undefined}
    />
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={null}>
      <EditorRoute />
    </Suspense>
  );
}
