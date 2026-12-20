"use client";

import { useState } from "react";
import { BotonCopiar } from "@/components/BotonCopiar";
import { Icono } from "@/components/Iconos";
import { Ventana } from "@/components/Ventana";
import { FormularioNuevo } from "./FormularioNuevo";
import { FormularioInvitar } from "./FormularioInvitar";

// Un solo botón para sumar gente: con su propia cuenta (enlace) o sin cuenta.
export function AgregarBarbero({ invitacion, salon }: { invitacion: string; salon: string }) {
  const [abierto, setAbierto] = useState(false);
  const mensaje = `Únete al equipo de ${salon} en Nura para ver tu agenda: ${invitacion}`;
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
            <strong>Ya tiene cuenta en Nura</strong>
            <span className="meta">Escribe su celular y le llega tu invitación. Al aceptarla ve su agenda y sube sus trabajos.</span>
            <FormularioInvitar invitacion={invitacion} salon={salon} conEnlace={false} />
          </div>
          <div className="agregar-opcion">
            <strong>Que cree su cuenta</strong>
            <span className="meta">Si todavía no tiene cuenta, mándale el enlace: se registra y te llega su solicitud.</span>
            <div className="fila" style={{ gap: 8 }}>
              <BotonCopiar texto={invitacion} etiqueta="Copiar enlace" />
              <a className="btn btn-sec" href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            </div>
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
