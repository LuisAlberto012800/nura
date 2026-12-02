"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { TarjetaSellos } from "@/components/TarjetaSellos";
import { Icono } from "@/components/Iconos";
import { porSello, type Beneficio } from "@/lib/lealtad";
import { entregarBeneficio, marcarSello } from "@/app/lealtad/acciones";

type Props = {
  clienteId: string;
  tarjeta: { id: string; nombre: string; espacios: number; activa: boolean; beneficios: (Beneficio & { id: string })[] };
  sellos: number;
  entregados: number[]; // sellos cuyo beneficio ya se entregó en esta ronda
};

export function SellosCliente({ clienteId, tarjeta, sellos, entregados }: Props) {
  const router = useRouter();
  const [enCurso, iniciar] = useTransition();
  const [error, setError] = useState("");
  const pendientes = [...porSello(tarjeta.beneficios)].filter(([n]) => n <= sellos && !entregados.includes(n));
  const llena = sellos >= tarjeta.espacios;

  const correr = (f: () => Promise<{ error?: string }>) =>
    iniciar(async () => {
      setError("");
      const r = await f();
      if (r.error) setError(r.error);
      router.refresh();
    });

  return (
    <div className="tarjeta-lealtad">
      <div className="tarjeta-lealtad-cabeza">
        <div>
          <strong>{tarjeta.nombre}</strong>
          <span className="meta">
            {sellos} de {tarjeta.espacios} sellos{tarjeta.activa ? "" : " · tarjeta pausada"}
          </span>
        </div>
      </div>

      <TarjetaSellos espacios={tarjeta.espacios} sellos={sellos} beneficios={tarjeta.beneficios} />

      {pendientes.map(([n, opciones]) => (
        <div key={n} className="ganado" role="status">
          <span className="fila" style={{ gap: 8 }}>
            <Icono nombre="regalo" tamano={20} />
            <strong>{opciones.length > 1 ? `Ganó un beneficio del sello ${n}. Elige uno:` : `Ganó: ${opciones[0].descripcion}`}</strong>
          </span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {opciones.map((b) => (
              <button key={b.id} type="button" className={opciones.length > 1 ? "btn btn-sec" : "btn"} style={{ width: "auto", flex: "1 1 140px" }} disabled={enCurso} onClick={() => correr(() => entregarBeneficio(tarjeta.id, clienteId, b.id))}>
                {opciones.length > 1 ? b.descripcion : "Entregar"}
              </button>
            ))}
          </div>
          {n === tarjeta.espacios && <span className="meta">Al entregarlo, la tarjeta empieza otra vez.</span>}
        </div>
      ))}

      {error && <p className="aviso aviso-error" role="alert" style={{ margin: 0 }}>{error}</p>}

      <div className="fila" style={{ gap: 10 }}>
        <button type="button" className="btn" disabled={enCurso || llena || !tarjeta.activa} onClick={() => correr(() => marcarSello(tarjeta.id, clienteId, 1))}>
          <Icono nombre="check" tamano={18} grosor={2.6} />
          {enCurso ? "Guardando…" : "Marcar asistencia"}
        </button>
        <button type="button" className="btn btn-sec" style={{ width: "auto", flex: "none" }} disabled={enCurso || sellos === 0} onClick={() => correr(() => marcarSello(tarjeta.id, clienteId, -1))} aria-label="Quitar un sello">
          Quitar uno
        </button>
      </div>
    </div>
  );
}
