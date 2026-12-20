"use client";

import { useState } from "react";
import { Icono } from "@/components/Iconos";
import { Ventana } from "@/components/Ventana";
import { FormularioNuevo } from "./FormularioNuevo";
import { FormularioInvitar } from "./FormularioInvitar";

// Un solo botón para sumar gente: por su celular (si ya tiene cuenta le llega
// la invitación; si no, ahí mismo sale el enlace) o sin cuenta.
export function AgregarBarbero({ invitacion, salon }: { invitacion: string; salon: string }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button type="button" className="btn" onClick={() => setAbierto(true)}>
        <Icono nombre="mas" tamano={18} />
        Agregar barbero
      </button>
      {abierto && (
        <Ventana
          titulo="Agregar barbero"
          onCerrar={() => setAbierto(false)}
          acciones={
            <button type="button" className="btn btn-texto ancho" style={{ color: "var(--tinta-600)" }} onClick={() => setAbierto(false)}>
              Cerrar
            </button>
          }
        >
          <div className="agregar-opcion">
            <strong>Con su celular</strong>
            <span className="meta">Escribe su celular y le llega tu invitación. Al aceptarla ve su agenda y sube sus trabajos.</span>
            <FormularioInvitar invitacion={invitacion} salon={salon} />
          </div>
          <div className="agregar-opcion">
            <strong>Lo manejas tú, sin cuenta</strong>
            <span className="meta">Tú manejas su agenda. Después puede ligar su cuenta.</span>
            <FormularioNuevo />
          </div>
        </Ventana>
      )}
    </>
  );
}
