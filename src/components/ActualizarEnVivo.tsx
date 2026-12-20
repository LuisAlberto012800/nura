"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { crearClienteNavegador } from "@/lib/supabase/navegador";

// Mantiene al día una pantalla de citas (Hoy, Agenda, Mis reservaciones):
// - Con `salonId`, se actualiza al momento cuando entra, cambia o se cancela
//   una cita de esa barbería (migración 0017).
// - Siempre: al volver a la app (por ejemplo, si estaba en segundo plano en
//   el celular) y cada minuto mientras está a la vista, por si el aviso en
//   vivo no llega.
const CADA_MS = 60_000;
const MINIMO_MS = 4_000; // no actualizar más seguido que esto

export function ActualizarEnVivo({ salonId }: { salonId?: string }) {
  const router = useRouter();
  const ultima = useRef(Date.now());
  const pendiente = useRef<number | undefined>(undefined);

  useEffect(() => {
    const actualizar = () => {
      window.clearTimeout(pendiente.current);
      const falta = MINIMO_MS - (Date.now() - ultima.current);
      pendiente.current = window.setTimeout(() => {
        ultima.current = Date.now();
        router.refresh();
      }, Math.max(300, falta));
    };

    const alVolver = () => {
      if (document.visibilityState === "visible") actualizar();
    };
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("focus", alVolver);
    window.addEventListener("pageshow", alVolver);
    const reloj = window.setInterval(() => {
      if (document.visibilityState === "visible") actualizar();
    }, CADA_MS);

    let quitarCanal = () => {};
    if (salonId) {
      const supabase = crearClienteNavegador();
      const canal = supabase
        .channel(`citas-${salonId}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "citas", filter: `salon_id=eq.${salonId}` }, actualizar)
        .subscribe();
      quitarCanal = () => {
        supabase.removeChannel(canal);
      };
    }

    return () => {
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("focus", alVolver);
      window.removeEventListener("pageshow", alVolver);
      window.clearInterval(reloj);
      window.clearTimeout(pendiente.current);
      quitarCanal();
    };
  }, [router, salonId]);

  return null;
}
