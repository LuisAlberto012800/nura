"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { COOKIE_CERCA } from "@/lib/distancia";
import { Icono } from "./Iconos";
import { Ventana } from "./Ventana";

const PREGUNTADO = "nura_ubicacion_preguntada";

// Primera visita a Descubrir: pide permiso para mostrar primero lo más cerca.
// La ubicación se guarda solo en este teléfono (cookie), redondeada a ~100 m.
export function PedirUbicacion({ activa }: { activa: boolean }) {
  const router = useRouter();
  const [abierta, setAbierta] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    if (activa) return;
    try {
      if (!localStorage.getItem(PREGUNTADO)) setAbierta(true);
    } catch {
      setAbierta(true);
    }
  }, [activa]);

  const recordar = () => {
    try {
      localStorage.setItem(PREGUNTADO, "1");
    } catch {}
  };

  const usar = () => {
    recordar();
    if (!navigator.geolocation) {
      setAviso("Tu navegador no comparte la ubicación. Verás los trabajos más recientes.");
      return;
    }
    setBuscando(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const valor = `${p.coords.latitude.toFixed(3)},${p.coords.longitude.toFixed(3)}`;
        document.cookie = `${COOKIE_CERCA}=${valor}; Max-Age=${60 * 60 * 24 * 30}; Path=/; SameSite=Lax`;
        setBuscando(false);
        setAbierta(false);
        router.refresh();
      },
      (e) => {
        setBuscando(false);
        setAviso(
          e.code === e.PERMISSION_DENIED
            ? "No diste permiso. Puedes activarlo después en los ajustes de tu navegador; mientras, verás los trabajos más recientes."
            : "No pudimos encontrar tu ubicación. Intenta de nuevo en un momento.",
        );
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60_000 },
    );
  };

  const quitar = () => {
    document.cookie = `${COOKIE_CERCA}=; Max-Age=0; Path=/`;
    setAbierta(false);
    router.refresh();
  };

  return (
    <>
      <button type="button" className="ubicacion" onClick={() => { setAviso(null); setAbierta(true); }} aria-haspopup="dialog">
        <Icono nombre="ubicacion" tamano={16} />
        {activa ? "Cerca de ti" : "Guadalajara"}
      </button>
      {abierta && (
        <Ventana
          titulo={activa ? "Usando tu ubicación" : "¿Te mostramos lo más cerca?"}
          onCerrar={() => {
            recordar();
            setAbierta(false);
          }}
          acciones={
            activa ? (
              <>
                <button type="button" className="btn" onClick={usar} disabled={buscando}>
                  {buscando ? "Buscando…" : "Actualizar mi ubicación"}
                </button>
                <button type="button" className="btn btn-texto ancho" style={{ color: "var(--tinta-600)" }} onClick={quitar}>
                  Dejar de usarla
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn" onClick={usar} disabled={buscando} autoFocus>
                  {buscando ? "Buscando…" : "Usar mi ubicación"}
                </button>
                <button
                  type="button"
                  className="btn btn-texto ancho"
                  style={{ color: "var(--tinta-600)" }}
                  onClick={() => {
                    recordar();
                    setAbierta(false);
                  }}
                >
                  Ahora no
                </button>
              </>
            )
          }
        >
          <p style={{ margin: 0 }}>
            {activa
              ? "Los trabajos se ordenan por la distancia a la barbería."
              : "Con tu ubicación verás primero los trabajos de las barberías más cerca de ti. Solo se queda en tu teléfono; no la guardamos."}
          </p>
          {aviso && <p className="aviso aviso-error" style={{ margin: 0 }} role="alert">{aviso}</p>}
        </Ventana>
      )}
    </>
  );
}
