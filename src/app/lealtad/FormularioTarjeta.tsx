"use client";

import { useState } from "react";
import { useFormulario } from "@/lib/useFormulario";
import { TarjetaSellos } from "@/components/TarjetaSellos";
import { Icono } from "@/components/Iconos";
import { ESPACIOS_MAX, ESPACIOS_MIN } from "@/lib/lealtad";
import { crearTarjeta, type EstadoTarjeta } from "./acciones";

type Fila = { clave: number; en_sello: number; texto: string };

export function FormularioTarjeta() {
  const { estado, enviar, enviando } = useFormulario<EstadoTarjeta>(crearTarjeta, {});
  const [espacios, setEspacios] = useState(10);
  const [filas, setFilas] = useState<Fila[]>([{ clave: 1, en_sello: 10, texto: "" }]);
  const cambiarEspacios = (n: number) => {
    const v = Math.max(ESPACIOS_MIN, Math.min(ESPACIOS_MAX, n));
    setEspacios(v);
    // El beneficio que estaba en el último sello se mueve con él.
    setFilas((fs) => fs.map((f) => (f.en_sello === espacios || f.en_sello > v ? { ...f, en_sello: v } : f)));
  };
  const cambiar = (clave: number, cambio: Partial<Fila>) => setFilas((fs) => fs.map((f) => (f.clave === clave ? { ...f, ...cambio } : f)));
  const vista = filas.filter((f) => f.texto.trim()).map((f) => ({ en_sello: f.en_sello, descripcion: f.texto }));

  if (estado.ok) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <p className="aviso aviso-exito" role="status" style={{ margin: 0 }}>Tarjeta creada. Ya puedes marcar asistencias desde la ficha de cada cliente.</p>
        <button type="button" className="btn btn-sec" onClick={() => location.reload()}>
          Crear otra
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <label className="campo">
        <span>Nombre</span>
        <input name="nombre" placeholder="Tarjeta de cortes" maxLength={60} required />
      </label>

      <div className="campo">
        <span>Espacios (asistencias)</span>
        <div className="fila" style={{ gap: 10, alignItems: "center" }}>
          <button type="button" className="boton-redondo" aria-label="Menos espacios" onClick={() => cambiarEspacios(espacios - 1)} disabled={espacios <= ESPACIOS_MIN}>
            <Icono nombre="menos" tamano={18} />
          </button>
          <input name="espacios" type="number" inputMode="numeric" min={ESPACIOS_MIN} max={ESPACIOS_MAX} value={espacios} onChange={(e) => cambiarEspacios(Number(e.target.value) || ESPACIOS_MIN)} style={{ width: 80, textAlign: "center", fontWeight: 800 }} aria-label="Número de espacios" />
          <button type="button" className="boton-redondo" aria-label="Más espacios" onClick={() => cambiarEspacios(espacios + 1)} disabled={espacios >= ESPACIOS_MAX}>
            <Icono nombre="mas" tamano={18} />
          </button>
        </div>
      </div>

      <div className="campo">
        <span>Beneficios</span>
        <small>Pon uno al final y, si quieres, otros a la mitad. Si pones dos en el mismo sello, el cliente elige uno.</small>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 6 }}>
          {filas.map((f) => (
            <div key={f.clave} className="fila-beneficio">
              <label className="campo" style={{ padding: 0, background: "none" }}>
                <span style={{ fontSize: 12 }}>En el sello</span>
                <select name="b_sello" value={f.en_sello} onChange={(e) => cambiar(f.clave, { en_sello: Number(e.target.value) })}>
                  {Array.from({ length: espacios }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label className="campo" style={{ padding: 0, background: "none" }}>
                <span style={{ fontSize: 12 }}>Beneficio</span>
                <input name="b_texto" value={f.texto} onChange={(e) => cambiar(f.clave, { texto: e.target.value })} placeholder={f.en_sello === espacios ? "Corte gratis" : "Barba gratis"} maxLength={80} />
              </label>
              <button type="button" className="boton-redondo" aria-label="Quitar beneficio" onClick={() => setFilas((fs) => (fs.length > 1 ? fs.filter((x) => x.clave !== f.clave) : fs))} disabled={filas.length === 1}>
                <Icono nombre="basura" tamano={18} />
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="btn-texto" style={{ border: 0, alignSelf: "flex-start" }} onClick={() => setFilas((fs) => [...fs, { clave: Date.now(), en_sello: Math.max(1, Math.round(espacios / 2)), texto: "" }])}>
          + Agregar otro beneficio
        </button>
      </div>

      <div className="tarjeta-lealtad" aria-label="Así se verá">
        <span className="etiqueta">Así se verá</span>
        <TarjetaSellos espacios={espacios} sellos={0} beneficios={vista} />
      </div>

      {estado.error && <p className="aviso aviso-error" role="alert">{estado.error}</p>}
      <button className="btn" type="submit" disabled={enviando}>
        {enviando ? "Guardando…" : "Crear tarjeta"}
      </button>
    </form>
  );
}
