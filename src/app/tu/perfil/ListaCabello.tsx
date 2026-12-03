"use client";

import { useState } from "react";
import { useFormulario } from "@/lib/useFormulario";
import { guardarCabellos, type EstadoCabello } from "../acciones";

const OPCIONES = [
  { valor: "lacio", texto: "Lacio", nota: "Cae recto" },
  { valor: "ondulado", texto: "Ondulado", nota: "Forma una S suelta" },
  { valor: "rizado", texto: "Rizado", nota: "Espiral definida" },
  { valor: "afro", texto: "Afro", nota: "Rizo cerrado" },
];

export function ListaCabello({ guardados }: { guardados: string[] }) {
  const { estado, enviar, enviando } = useFormulario<EstadoCabello>(guardarCabellos, {});
  const [marcados, setMarcados] = useState(guardados);
  const [cambio, setCambio] = useState(false);
  const alternar = (v: string) => {
    setCambio(true);
    setMarcados((m) => (m.includes(v) ? m.filter((x) => x !== v) : [...m, v]));
  };

  return (
    <form onSubmit={(e) => { setCambio(false); enviar(e); }} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <ul className="lista-validacion">
        {OPCIONES.map((o) => (
          <li key={o.valor}>
            <label>
              <input type="checkbox" name="cabello" value={o.valor} checked={marcados.includes(o.valor)} onChange={() => alternar(o.valor)} />
              <span className="texto">
                <strong>{o.texto}</strong>
                <span>{o.nota}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {estado.error && <p className="aviso aviso-error" role="alert" style={{ margin: 0 }}>{estado.error}</p>}
      {estado.ok && !cambio && !enviando && (
        <p className="aviso aviso-exito" role="status" style={{ margin: 0 }}>
          Guardado. {marcados.length ? "Tu inicio muestra primero estos trabajos." : "Tu inicio muestra todos los tipos de cabello."}
        </p>
      )}
      <button className="btn" type="submit" disabled={enviando || !cambio}>
        {enviando ? "Guardando…" : "Guardar"}
      </button>
    </form>
  );
}
