"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { alternarSeguir } from "@/app/social/acciones";

const conteo = (n: number) => `${n.toLocaleString("es-MX")} ${n === 1 ? "seguidor" : "seguidores"}`;

// "Seguir" / "Siguiendo", como en Instagram. Sin cuenta, manda a entrar y regresa.
export function BotonSeguir({
  salonId,
  estilistaId = null,
  siguiendo,
  seguidores,
  volver,
  nombre,
  extra,
  antes,
}: {
  salonId: string;
  estilistaId?: string | null;
  siguiendo: boolean;
  seguidores: number;
  volver: string;
  nombre: string;
  extra?: React.ReactNode;
  antes?: React.ReactNode;
}) {
  const router = useRouter();
  const [sigo, setSigo] = useState(siguiendo);
  const [total, setTotal] = useState(seguidores);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  const tocar = () => {
    const nuevo = !sigo;
    setError(null);
    setSigo(nuevo);
    setTotal((t) => Math.max(0, t + (nuevo ? 1 : -1)));
    iniciar(async () => {
      const r = await alternarSeguir(salonId, estilistaId, nuevo, volver);
      if (r.entrar || r.error) {
        setSigo(!nuevo);
        setTotal((t) => Math.max(0, t + (nuevo ? -1 : 1)));
        if (r.entrar) router.push(r.entrar);
        else setError(r.error ?? null);
      }
    });
  };

  return (
    <div className="seguir">
      <button
        type="button"
        className={`btn boton-seguir${sigo ? " siguiendo" : ""}`}
        onClick={tocar}
        disabled={pendiente}
        aria-pressed={sigo}
        aria-label={sigo ? `Dejar de seguir a ${nombre}` : `Seguir a ${nombre}`}
      >
        {sigo ? "Siguiendo" : "Seguir"}
      </button>
      {antes}
      <span className="seguidores">
        <strong>{total.toLocaleString("es-MX")}</strong> {total === 1 ? "seguidor" : "seguidores"}
      </span>
      {extra}
      {error && (
        <span className="aviso aviso-error" role="alert" style={{ margin: 0, width: "100%" }}>
          {error}
        </span>
      )}
      <span className="solo-lector" aria-live="polite">{conteo(total)}</span>
    </div>
  );
}
