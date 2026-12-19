"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Cargador } from "./Cargador";

// Botón de un formulario que avisa mientras se guarda: se desactiva, cambia
// su texto y, con `pantalla`, cubre la pantalla con la animación de Nura y
// una línea de lo que está pasando.
export function BotonEnviar({
  children,
  cargando = "Un momento…",
  pantalla,
  className = "btn",
  style,
}: {
  children: ReactNode;
  cargando?: string;
  pantalla?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const { pending } = useFormStatus();
  return (
    <>
      <button type="submit" className={className} style={style} disabled={pending} aria-busy={pending}>
        {pending ? cargando : children}
      </button>
      {pending && pantalla && (
        <div className="carga-global" role="status" aria-live="polite" aria-busy="true">
          <div className="carga-con-texto">
            <Cargador />
            <p>{pantalla}</p>
          </div>
        </div>
      )}
    </>
  );
}
