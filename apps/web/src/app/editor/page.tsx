"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { EditorWorkspace } from "@/components/editor/EditorWorkspace";

function EditorRoute() {
  const model = useSearchParams().get("model") ?? undefined;
  return <EditorWorkspace modelSlug={model} />;
}

export default function EditorPage() {
  return (
    <Suspense fallback={null}>
      <EditorRoute />
    </Suspense>
  );
}
