"use client";

import { useState } from "react";
import { useFormulario } from "@/lib/useFormulario";
import { darDeAlta, type EstadoAlta } from "./acciones";

type Tipo = "barberia" | "independiente";

export function FormularioAlta({ tipoInicial = "barberia" }: { tipoInicial?: Tipo }) {
  const { estado, enviar, enviando } = useFormulario<EstadoAlta>(darDeAlta, {});
  const [tipo, setTipo] = useState<Tipo>(tipoInicial);
  const solo = tipo === "independiente";
  return (
    <form onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <input type="hidden" name="tipo" value={tipo} />
      <div className="campo">
        <span>¿Cómo trabajas?</span>
        <div className="opciones-cabello">
          <button type="button" className={`opcion-cabello${!solo ? " activo" : ""}`} aria-pressed={!solo} onClick={() => setTipo("barberia")}>
            <strong>Tengo una barbería</strong>
            <span>Con local y, si quieres, con equipo</span>
          </button>
          <button type="button" className={`opcion-cabello${solo ? " activo" : ""}`} aria-pressed={solo} onClick={() => setTipo("independiente")}>
            <strong>Barbero independiente</strong>
            <span>Trabajo por mi cuenta y pongo mi horario</span>
          </button>
        </div>
      </div>

      {solo && (
        <label className="campo">
          <span>Tu nombre</span>
          <input id="tu_nombre" name="tu_nombre" autoComplete="name" placeholder="Daniel Robles" required />
          <small>Así aparecerás en tu perfil.</small>
        </label>
      )}
      <label className="campo">
        <span>{solo ? "Nombre de tu página" : "Nombre de tu barbería o estética"}</span>
        <input key={tipo} id="nombre" name="nombre" autoComplete="organization" placeholder={solo ? "Daniel Barber" : "Salón Alba"} required={!solo} />
        {solo && <small>Opcional. Si lo dejas vacío, usamos tu nombre.</small>}
      </label>
      <label className="campo">
        <span>{solo ? "Colonia donde atiendes" : "Colonia"}</span>
        <input id="colonia" name="colonia" placeholder="Providencia" required />
      </label>
      <label className="campo">
        <span>{solo ? "Tu WhatsApp" : "WhatsApp del negocio"}</span>
        <input id="whatsapp" name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" placeholder="33 1234 5678" />
        <small>Opcional. Es a donde te van a escribir para reservar.</small>
      </label>
      {!solo && (
        <label className="campo">
          <span>Tu nombre</span>
          <input id="tu_nombre" name="tu_nombre" autoComplete="name" placeholder="Daniela Robles" required />
          <small>Así aparecerás en tu perfil de estilista.</small>
        </label>
      )}

      {estado.error && <p className="aviso aviso-error" role="alert">{estado.error}</p>}

      <button className="btn" type="submit" disabled={enviando}>
        {enviando ? "Guardando…" : "Siguiente"}
      </button>
    </form>
  );
}
