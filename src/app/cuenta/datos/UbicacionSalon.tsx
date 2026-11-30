"use client";

import { useState } from "react";
import { guardarUbicacion } from "../acciones";

// "Usar mi ubicación actual": el encargado la toma estando en su barbería.
export function UbicacionSalon({ guardada }: { guardada: boolean }) {
  const [hay, setHay] = useState(guardada);
  const [estado, setEstado] = useState<"" | "buscando" | "ok">("");
  const [error, setError] = useState<string | null>(null);

  const tomar = () => {
    setError(null);
    if (!navigator.geolocation) return setError("Este navegador no comparte la ubicación.");
    setEstado("buscando");
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        const r = await guardarUbicacion(p.coords.latitude, p.coords.longitude);
        if (r.error) {
          setEstado("");
          return setError(r.error);
        }
        setHay(true);
        setEstado("ok");
      },
      (e) => {
        setEstado("");
        setError(e.code === e.PERMISSION_DENIED ? "No diste permiso de ubicación. Actívalo en los ajustes del navegador e intenta de nuevo." : "No pudimos encontrar tu ubicación. Intenta de nuevo.");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };

  return (
    <section className="tarjeta" aria-labelledby="ubicacion-salon" style={{ gap: 10 }}>
      <h2 id="ubicacion-salon" className="etiqueta">Ubicación en el mapa</h2>
      <p style={{ margin: 0, fontSize: 14 }}>
        {hay ? (
          <strong style={{ color: "var(--exito-500)" }}>{estado === "ok" ? "Listo, ubicación guardada." : "Ubicación guardada."}</strong>
        ) : (
          <strong>Sin ubicación todavía.</strong>
        )}{" "}
        <span className="meta">
          {hay ? "Tus trabajos salen primero a quien busca cerca de tu barbería." : "Sin ella, tus trabajos no salen por cercanía en Descubrir."}
        </span>
      </p>
      <button type="button" className="btn btn-sec" onClick={tomar} disabled={estado === "buscando"}>
        {estado === "buscando" ? "Buscando…" : hay ? "Actualizar con mi ubicación actual" : "Usar mi ubicación actual"}
      </button>
      <small className="meta">Hazlo estando dentro de tu barbería.</small>
      {error && <p className="aviso aviso-error" role="alert" style={{ margin: 0 }}>{error}</p>}
    </section>
  );
}
