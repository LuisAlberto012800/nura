"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { alternarGuardado } from "@/app/social/acciones";

// Corazón para guardar un trabajo en "Mis guardados".
export function BotonGuardar({ trabajoId, salonId, guardado, volver, clase = "boton-redondo sobre-foto" }: { trabajoId: string; salonId: string; guardado: boolean; volver: string; clase?: string }) {
  const router = useRouter();
  const [lleno, setLleno] = useState(guardado);
  const [, iniciar] = useTransition();

  const tocar = () => {
    const nuevo = !lleno;
    setLleno(nuevo);
    iniciar(async () => {
      const r = await alternarGuardado(trabajoId, salonId, nuevo, volver);
      if (r.entrar || r.error) {
        setLleno(!nuevo);
        if (r.entrar) router.push(r.entrar);
      }
    });
  };

  return (
    <button type="button" className={`${clase} boton-guardar${lleno ? " lleno" : ""}`} onClick={tocar} aria-pressed={lleno} aria-label={lleno ? "Quitar de mis guardados" : "Guardar"}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 20.2s-7.4-4.6-7.4-10.4A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.4 2.5c0 5.8-7.4 10.4-7.4 10.4z"
          fill={lleno ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
