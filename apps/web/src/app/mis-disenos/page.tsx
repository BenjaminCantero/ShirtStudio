import type { Metadata } from "next";
import { MisDisenosView } from "@/components/mis-disenos/MisDisenosView";

export const metadata: Metadata = { title: "Mis diseños | CreateShirt" };

// TODO (T03): sin sesión, redirigir a /iniciar-sesion cuando exista auth real.
// El código previo no validaba sesión; se mantiene ese comportamiento.
export default function MisDisenosPage() {
  return <MisDisenosView />;
}
