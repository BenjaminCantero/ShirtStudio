import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Se invoca ante cualquier error de render 3D: el editor activa el fallback SVG. */
  onError?: (error: unknown) => void;
}

/**
 * Límite de error del visor 3D. Además de mostrar el aviso, notifica al editor para que
 * sustituya el visor por el fallback SVG aunque el fallo ocurra después de montar.
 */
export class ErrorVisor extends Component<Props, { error: boolean }> {
  override state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  override componentDidCatch(error: unknown) {
    this.props.onError?.(error);
  }
  override render() {
    return this.state.error ? (
      <p role="alert">No se pudo cargar el kit 3D. Se muestra la vista 2D.</p>
    ) : (
      this.props.children
    );
  }
}
