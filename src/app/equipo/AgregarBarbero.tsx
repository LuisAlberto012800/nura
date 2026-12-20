"use client";

import { useState } from "react";
import { Icono } from "@/components/Iconos";
import { Ventana } from "@/components/Ventana";
import { FormularioNuevo } from "./FormularioNuevo";
import { FormularioInvitar } from "./FormularioInvitar";

type Paso = "elegir" | "invitar" | "nuevo";

// Agregar barbero: primero solo dos botones, y cada uno abre su formulario.
// - Enviar invitación: por su celular. Si ya tiene cuenta le llega; si no,
//   ahí mismo sale el enlace.
// - Crear un nuevo barbero: sin cuenta, el encargado maneja su agenda.
export function AgregarBarbero({ invitacion, salon }: { invitacion: string; salon: string }) {
  const [paso, setPaso] = useState<Paso | null>(null);
  const cerrar = () => setPaso(null);
  const titulo = paso === "invitar" ? "Enviar invitación" : paso === "nuevo" ? "Crear un nuevo barbero" : "Agregar barbero";
  return (
    <>
      <button type="button" className="btn" onClick={() => setPaso("elegir")}>
        <Icono nombre="mas" tamano={18} />
        Agregar barbero
      </button>
      {paso && (
        <Ventana
          titulo={titulo}
          onCerrar={cerrar}
          acciones={
            paso === "elegir" ? (
              <button type="button" className="btn btn-texto ancho" style={{ color: "var(--tinta-600)" }} onClick={cerrar}>
                Cerrar
              </button>
            ) : (
              <button type="button" className="btn btn-texto ancho" style={{ color: "var(--tinta-600)" }} onClick={() => setPaso("elegir")}>
                Atrás
              </button>
            )
          }
        >
          {paso === "elegir" && (
            <div className="agregar-botones">
              <button type="button" className="btn" onClick={() => setPaso("invitar")} autoFocus>
                Enviar invitación
              </button>
              <button type="button" className="btn btn-sec" onClick={() => setPaso("nuevo")}>
                Crear un nuevo barbero
              </button>
            </div>
          )}
          {paso === "invitar" && <FormularioInvitar invitacion={invitacion} salon={salon} enfocar />}
          {paso === "nuevo" && (
            <>
              <span className="meta">Tú manejas su agenda. Después puede ligar su cuenta.</span>
              <FormularioNuevo />
            </>
          )}
        </Ventana>
      )}
    </>
  );
}
