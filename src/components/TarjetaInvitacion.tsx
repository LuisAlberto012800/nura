"use client";

import { useActionState } from "react";
import { BotonEnviar } from "./BotonEnviar";
import { responderInvitacion, type EstadoInvitacion } from "@/app/tu/acciones";

// Una barbería invitó a esta cuenta a su equipo (la buscó por su celular).
// Al aceptar entra directo a su agenda.
export function TarjetaInvitacion({ id, salon, colonia }: { id: string; salon: string; colonia?: string | null }) {
  const [estado, enviar] = useActionState<EstadoInvitacion, FormData>(responderInvitacion, {});
  return (
    <section className="tarjeta tarjeta-aviso" aria-label={`Invitación de ${salon}`}>
      <strong style={{ fontSize: 16 }}>
        {salon}
        {colonia ? <span className="meta"> · {colonia}</span> : null} te invitó a su equipo
      </strong>
      <span className="meta">
        Si trabajas ahí, acepta: verás tu agenda, tus clientes y podrás subir tus trabajos. Si no la conoces, toca No trabajo ahí.
      </span>
      {estado.error && (
        <p className="aviso aviso-error" role="alert" style={{ margin: 0 }}>
          {estado.error}
        </p>
      )}
      <form action={enviar} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <input type="hidden" name="invitacion" value={id} />
        <input type="hidden" name="respuesta" value="aceptar" />
        <BotonEnviar cargando="Entrando…" pantalla={`Entrando al equipo de ${salon}…`}>
          Aceptar
        </BotonEnviar>
      </form>
      <form action={enviar}>
        <input type="hidden" name="invitacion" value={id} />
        <input type="hidden" name="respuesta" value="rechazar" />
        <BotonEnviar className="btn btn-texto ancho" cargando="Un momento…" style={{ color: "var(--tinta-600)" }}>
          No trabajo ahí
        </BotonEnviar>
      </form>
    </section>
  );
}
