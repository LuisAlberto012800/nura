"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Cargador } from "./Cargador";
import { registrarPantalla } from "@/lib/historial";

// Muestra la animación de carga de Nura en cualquier cambio de pantalla:
// también al abrir una pantalla dentro de otra (una cita, un cliente), al
// cambiar Día / Semana / Mes o al regresar con el botón de atrás.
// Se quita sola en cuanto la pantalla nueva aparece.
const ESPERA_MS = 120; // si la pantalla llega antes, no se muestra nada
const LIMITE_MS = 15000; // por si la navegación no ocurre, que no se quede pegada

// "/agenda" + "vista=semana" -> "/agenda?vista=semana", con el mismo formato
// venga de la dirección o de Next.
function clave(ruta: string, busqueda: string): string {
  const q = new URLSearchParams(busqueda).toString();
  return q ? `${ruta}?${q}` : ruta;
}

export function CargaNavegacion() {
  const ruta = usePathname();
  const parametros = useSearchParams();
  const [visible, setVisible] = useState(false);
  const espera = useRef<number | undefined>(undefined);
  const limite = useRef<number | undefined>(undefined);
  // La pantalla que se está viendo, para no mostrar la animación si la nueva
  // ya llegó (por ejemplo, al regresar con atrás llega de memoria al instante).
  const enPantalla = useRef("");

  // Llegó la pantalla nueva: se quita.
  useEffect(() => {
    enPantalla.current = clave(ruta, parametros.toString());
    registrarPantalla(enPantalla.current);
    window.clearTimeout(espera.current);
    window.clearTimeout(limite.current);
    setVisible(false);
  }, [ruta, parametros]);

  useEffect(() => {
    const empezar = (destino: string) => {
      window.clearTimeout(espera.current);
      window.clearTimeout(limite.current);
      espera.current = window.setTimeout(() => {
        if (enPantalla.current !== destino) setVisible(true);
      }, ESPERA_MS);
      limite.current = window.setTimeout(() => setVisible(false), LIMITE_MS);
    };

    const alTocar = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const enlace = (e.target as Element | null)?.closest?.("a");
      if (!enlace || !enlace.href) return;
      if ((enlace.target && enlace.target !== "_self") || enlace.hasAttribute("download") || "sinCarga" in enlace.dataset) return;
      const destino = new URL(enlace.href, window.location.href);
      if (destino.origin !== window.location.origin) return;
      if (destino.pathname.startsWith("/api/")) return;
      // Mismo lugar (o solo un ancla #): no hay pantalla nueva.
      const objetivo = clave(destino.pathname, destino.search);
      if (objetivo === clave(window.location.pathname, window.location.search)) return;
      empezar(objetivo);
    };

    // Formularios que llevan a otra pantalla (por ejemplo, la búsqueda).
    // Los que se envían por dentro de la app (guardar, reservar) ya tienen su
    // propio "Un momento…": esos cancelan el envío normal y aquí se ignoran.
    const alEnviar = (e: SubmitEvent) => {
      const forma = e.target as HTMLFormElement | null;
      if (!forma || forma.target || !forma.getAttribute("action")) return;
      queueMicrotask(() => {
        if (e.defaultPrevented) return;
        const destino = new URL(forma.action, window.location.href);
        empezar(clave(destino.pathname, new URLSearchParams(new FormData(forma) as unknown as string).toString()));
      });
    };

    const alRegresar = () => empezar(clave(window.location.pathname, window.location.search));

    document.addEventListener("click", alTocar);
    document.addEventListener("submit", alEnviar);
    window.addEventListener("popstate", alRegresar);
    return () => {
      document.removeEventListener("click", alTocar);
      document.removeEventListener("submit", alEnviar);
      window.removeEventListener("popstate", alRegresar);
      window.clearTimeout(espera.current);
      window.clearTimeout(limite.current);
    };
  }, []);

  if (!visible) return null;
  return (
    <div className="carga-global" role="status" aria-live="polite" aria-busy="true">
      <Cargador />
    </div>
  );
}
