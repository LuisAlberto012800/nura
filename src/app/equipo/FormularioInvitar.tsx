"use client";

import { useActionState } from "react";
import { BotonCopiar } from "@/components/BotonCopiar";
import { BotonEnviar } from "@/components/BotonEnviar";
import { invitarPorCelular, type EstadoInvitar } from "./acciones";

// El encargado escribe el celular del barbero que ya tiene cuenta y le llega
// una invitación, como una solicitud de amistad. Si ese celular no tiene
// cuenta, se ofrece el enlace para que se registre.
// `estilista`: para ligar la cuenta a un perfil que ya existe (sin cuenta).
// La opción "Todavía no tiene cuenta" (el enlace) solo aparece cuando ninguna
// cuenta de Nura tiene ese celular.
export function FormularioInvitar({ invitacion, salon, estilista, enfocar }: { invitacion: string; salon: string; estilista?: string; enfocar?: boolean }) {
  const [estado, enviar] = useActionState<EstadoInvitar, FormData>(invitarPorCelular, {});
  const mensaje = `Únete al equipo de ${salon} en Nura para ver tu agenda: ${invitacion}`;
  return (
    <form action={enviar} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {estilista && <input type="hidden" name="estilista" value={estilista} />}
      <label className="campo">
        <span>Su celular</span>
        <input name="celular" type="tel" inputMode="tel" autoComplete="off" placeholder="33 1234 5678" maxLength={20} required autoFocus={enfocar} />
        <small>El que tiene en su cuenta de Nura. Le llega tu invitación y la acepta desde su cuenta.</small>
      </label>
      {estado.enviada && (
        <p className="aviso aviso-exito" role="status" style={{ margin: 0 }}>
          Listo, le llegó tu invitación a {estado.enviada}. En cuanto la acepte aparece en tu equipo.
        </p>
      )}
      {estado.error && !estado.sinCuenta && (
        <p className="aviso aviso-error" role="alert" style={{ margin: 0 }}>
          {estado.error}
        </p>
      )}
      {estado.sinCuenta && (
        <div className="sin-cuenta" role="status">
          <strong>Todavía no tiene cuenta</strong>
          <span>
            Ninguna cuenta de Nura tiene el {estado.sinCuenta}. Mándale el enlace: se registra con ese celular y te llega su solicitud.
          </span>
          <div className="fila" style={{ gap: 8 }}>
            <BotonCopiar texto={invitacion} etiqueta="Copiar enlace" />
            <a className="btn btn-sec" href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          </div>
        </div>
      )}
      <BotonEnviar cargando="Buscando su cuenta…">Enviar invitación</BotonEnviar>
    </form>
  );
}
