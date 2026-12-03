"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { alternarGuardado } from "@/app/social/acciones";

// Estrella para guardar un trabajo en "Mis favoritos".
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
    <button type="button" className={`${clase} boton-guardar${lleno ? " lleno" : ""}`} onClick={tocar} aria-pressed={lleno} aria-label={lleno ? "Quitar de mis favoritos" : "Agregar a mis favoritos"}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"
          fill={lleno ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
