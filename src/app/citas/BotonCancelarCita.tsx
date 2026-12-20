"use client";

import { useActionState, useEffect, useState } from "react";
import { BotonEnviar } from "@/components/BotonEnviar";
import { Ventana } from "@/components/Ventana";
import { cancelarMiCita, type EstadoCancelar } from "./acciones";

// Cancelar una reservación próxima: pide confirmación con los datos de la cita.
export function BotonCancelarCita({ id, servicio, cuando, salon }: { id: string; servicio: string; cuando: string; salon: string }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, enviar] = useActionState<EstadoCancelar, FormData>(cancelarMiCita, {});
  useEffect(() => {
    if (estado.ok) setAbierto(false);
  }, [estado]);
  return (
    <>
      <button type="button" className="btn btn-texto ancho boton-cancelar-cita" onClick={() => setAbierto(true)}>
        Cancelar cita
      </button>
      {abierto && (
        <Ventana
          titulo="¿Cancelar tu cita?"
          onCerrar={() => setAbierto(false)}
          acciones={
            <form action={enviar} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <input type="hidden" name="cita" value={id} />
              <BotonEnviar className="btn btn-peligro" cargando="Cancelando…" pantalla="Cancelando tu cita…">
                Sí, cancelar cita
              </BotonEnviar>
              <button type="button" className="btn btn-texto ancho" style={{ color: "var(--tinta-600)" }} onClick={() => setAbierto(false)} autoFocus>
                No, mantenerla
              </button>
            </form>
          }
        >
          <p style={{ margin: 0 }}>
            <span style={{ fontWeight: 700 }}>{servicio}</span> · {cuando} en {salon}.
          </p>
          <p className="meta" style={{ margin: 0 }}>
            El horario queda libre para alguien más y {salon} verá que la cancelaste.
          </p>
          {estado.error && (
            <p className="aviso aviso-error" role="alert" style={{ margin: 0 }}>
              {estado.error}
            </p>
          )}
        </Ventana>
      )}
    </>
  );
}
