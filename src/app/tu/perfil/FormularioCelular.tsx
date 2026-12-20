"use client";

import { useActionState } from "react";
import { BotonEnviar } from "@/components/BotonEnviar";
import { guardarCelular, type EstadoCelular } from "../acciones";

// Celular de la cuenta: sirve para reservar y para que una barbería te
// encuentre e invite a su equipo.
export function FormularioCelular({ actual }: { actual: string | null }) {
  const [estado, enviar] = useActionState<EstadoCelular, FormData>(guardarCelular, {});
  return (
    <form action={enviar} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <label className="campo">
        <span>Tu celular</span>
        <input name="celular" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="33 1234 5678" defaultValue={actual ?? ""} maxLength={20} />
        <small>Si eres barbero, tu barbería te encuentra con este número para invitarte a su equipo. Solo ve tu nombre, no tu número.</small>
      </label>
      {estado.error && (
        <p className="aviso aviso-error" role="alert" style={{ margin: 0 }}>
          {estado.error}
        </p>
      )}
      {estado.ok && (
        <p className="aviso aviso-exito" role="status" style={{ margin: 0 }}>
          Listo, guardamos tu celular.
        </p>
      )}
      <BotonEnviar className="btn btn-sec" cargando="Guardando…">
        Guardar celular
      </BotonEnviar>
    </form>
  );
}
