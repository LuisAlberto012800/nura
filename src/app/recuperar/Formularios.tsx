"use client";

import Link from "next/link";
import { useFormulario } from "@/lib/useFormulario";
import { guardarContrasena, pedirRecuperacion, type EstadoRecuperar } from "./acciones";

export function FormularioRecuperar() {
  const { estado, enviar, enviando } = useFormulario<EstadoRecuperar>(pedirRecuperacion, {});
  return (
    <form onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <label className="campo">
        <span>Correo</span>
        <input name="correo" type="email" autoComplete="email" inputMode="email" required />
      </label>
      {estado.error && <p className="aviso aviso-error" role="alert">{estado.error}</p>}
      {estado.aviso && <p className="aviso aviso-azul" role="status">{estado.aviso}</p>}
      {estado.proveedor && (
        <p className="aviso aviso-neutro" role="status">
          Esta cuenta entra con {estado.proveedor}, así que no tiene contraseña. <Link href="/entrar">Entra con el botón de {estado.proveedor}</Link>.
        </p>
      )}
      {estado.sinCuenta ? (
        <div className="sin-cuenta" role="status">
          <strong>{estado.sinCuenta} no tiene cuenta en Nura</strong>
          <span>Puedes crear una cuenta nueva con este correo, o revisar si lo escribiste bien.</span>
          <Link className="btn" href={`/registro?correo=${encodeURIComponent(estado.sinCuenta)}`}>
            Crear cuenta con este correo
          </Link>
          <button className="btn btn-sec" type="submit" disabled={enviando}>
            {enviando ? "Un momento…" : "Revisar otro correo"}
          </button>
        </div>
      ) : (
        <button className="btn" type="submit" disabled={enviando}>
          {enviando ? "Un momento…" : "Continuar"}
        </button>
      )}
    </form>
  );
}

export function FormularioNuevaContrasena() {
  const { estado, enviar, enviando } = useFormulario<EstadoRecuperar>(guardarContrasena, {});
  return (
    <form onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <label className="campo">
        <span>Contraseña nueva</span>
        <input name="contrasena" type="password" autoComplete="new-password" minLength={8} required />
        <small>Al menos 8 caracteres.</small>
      </label>
      <label className="campo">
        <span>Repítela</span>
        <input name="repetir" type="password" autoComplete="new-password" minLength={8} required />
      </label>
      {estado.error && <p className="aviso aviso-error" role="alert">{estado.error}</p>}
      <button className="btn" type="submit" disabled={enviando}>
        {enviando ? "Guardando…" : "Guardar y entrar"}
      </button>
    </form>
  );
}
