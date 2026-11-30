"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { CanvasWrapper } from "@/components/editor/CanvasWrapper";
import EditorLayout from "./layout";

export default function EditorPage() {
  const searchParams = useSearchParams();
  const model = searchParams.get("model") ?? undefined;

  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const designId = segments.length > 1 ? segments[1] : undefined;

  if (!model && !designId) {
    return (
      <EditorLayout modelSlug={undefined} designId={undefined}>
        <CanvasWrapper state="idle" />
      </EditorLayout>
    );
  }

  return (
    <EditorLayout modelSlug={model} designId={designId}>
      <CanvasWrapper state="idle" />
    </EditorLayout>
  );
}
