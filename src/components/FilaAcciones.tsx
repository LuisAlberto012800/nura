"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { BotonEnviar } from "./BotonEnviar";
import { Icono } from "./Iconos";
import { Ventana } from "./Ventana";

type EstadoEliminar = { error?: string; ok?: boolean };

type Eliminar = {
  titulo: string; // "¿Eliminar Corte clásico?"
  texto: string; // qué se borra y qué se queda
  boton: string; // "Sí, eliminar"
  cargando: string; // "Eliminando Corte clásico…"
  accion: (estado: EstadoEliminar, datos: FormData) => Promise<EstadoEliminar>;
  campos: Record<string, string>;
};

// Fila de una lista del encargado (servicios, barberos) con dos atajos:
// - Deslizar de izquierda a derecha descubre un lápiz (modificar) y una
//   cruz (eliminar).
// - Dejar apretado (o clic derecho en computadora) abre un menú con
//   Modificar y Eliminar.
// Eliminar siempre pide confirmación. Sin `eliminar`, solo sale el lápiz.
const ANCHO_ACCIONES = 112;
const ESPERA_APRETADO = 480;
const EVENTO_ABRIR = "nura-fila-abierta";

export function FilaAcciones({
  nombre,
  editar,
  eliminar,
  className,
  children,
}: {
  nombre: string;
  editar: string;
  eliminar?: Eliminar;
  className?: string;
  children: ReactNode;
}) {
  const id = useRef(Math.random().toString(36).slice(2));
  const [desliz, setDesliz] = useState(0);
  const [arrastrando, setArrastrando] = useState(false);
  const [menu, setMenu] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const inicio = useRef<{ x: number; y: number; base: number; eje: "x" | "y" | null } | null>(null);
  const reloj = useRef<number | undefined>(undefined);
  const suprimirClic = useRef(false);
  const abierta = desliz > 0;
  const anchoAcciones = eliminar ? ANCHO_ACCIONES : ANCHO_ACCIONES / 2;

  // Solo una fila abierta a la vez.
  useEffect(() => {
    const otra = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== id.current) setDesliz(0);
    };
    window.addEventListener(EVENTO_ABRIR, otra);
    return () => window.removeEventListener(EVENTO_ABRIR, otra);
  }, []);

  const abrir = () => {
    setDesliz(anchoAcciones);
    window.dispatchEvent(new CustomEvent(EVENTO_ABRIR, { detail: id.current }));
  };
  const cerrar = () => setDesliz(0);

  const alBajar = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    inicio.current = { x: e.clientX, y: e.clientY, base: desliz, eje: null };
    window.clearTimeout(reloj.current);
    reloj.current = window.setTimeout(() => {
      // Dejó apretado sin moverse: menú.
      if (inicio.current && inicio.current.eje === null) {
        suprimirClic.current = true;
        inicio.current = null;
        cerrar();
        setMenu(true);
        if (navigator.vibrate) navigator.vibrate(12);
      }
    }, ESPERA_APRETADO);
  };

  const alMover = (e: React.PointerEvent) => {
    const i = inicio.current;
    if (!i) return;
    const dx = e.clientX - i.x;
    const dy = e.clientY - i.y;
    if (i.eje === null && Math.hypot(dx, dy) > 8) {
      window.clearTimeout(reloj.current);
      i.eje = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (i.eje === "x") {
        setArrastrando(true);
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      }
    }
    if (i.eje === "x") setDesliz(Math.max(0, Math.min(anchoAcciones + 24, i.base + dx)));
  };

  const alSoltar = () => {
    window.clearTimeout(reloj.current);
    const i = inicio.current;
    inicio.current = null;
    if (!i) return;
    if (i.eje === "x") {
      suprimirClic.current = true;
      window.setTimeout(() => (suprimirClic.current = false), 400);
      setArrastrando(false);
      setDesliz((d) => {
        const quedaAbierta = d > anchoAcciones / 2;
        if (quedaAbierta) window.dispatchEvent(new CustomEvent(EVENTO_ABRIR, { detail: id.current }));
        return quedaAbierta ? anchoAcciones : 0;
      });
    }
  };

  // Después de deslizar o dejar apretado, el toque no abre el enlace de la
  // fila. Con la fila abierta, tocarla la cierra.
  const alClic = (e: React.MouseEvent) => {
    if (suprimirClic.current) {
      e.preventDefault();
      e.stopPropagation();
      suprimirClic.current = false;
      return;
    }
    if (abierta) {
      e.preventDefault();
      e.stopPropagation();
      cerrar();
    }
  };

  return (
    <>
      <div className={`fila-acciones${abierta ? " abierta" : ""}${className ? ` ${className}` : ""}`}>
        <div className="fila-acciones-botones" style={{ width: anchoAcciones }}>
          <Link href={editar} className="fila-accion editar" aria-label={`Modificar ${nombre}`} tabIndex={abierta ? 0 : -1} onFocus={abrir}>
            <Icono nombre="lapiz" tamano={20} />
          </Link>
          {eliminar && (
            <button
              type="button"
              className="fila-accion eliminar"
              aria-label={`Eliminar ${nombre}`}
              tabIndex={abierta ? 0 : -1}
              onFocus={abrir}
              onClick={() => {
                cerrar();
                setConfirmar(true);
              }}
            >
              <Icono nombre="cerrar" tamano={20} />
            </button>
          )}
        </div>
        <div
          className="fila-acciones-frente"
          style={{ transform: `translateX(${desliz}px)`, transition: arrastrando ? "none" : undefined }}
          onPointerDown={alBajar}
          onPointerMove={alMover}
          onPointerUp={alSoltar}
          onPointerCancel={alSoltar}
          onClickCapture={alClic}
          onContextMenu={(e) => {
            e.preventDefault();
            window.clearTimeout(reloj.current);
            inicio.current = null;
            setMenu(true);
          }}
        >
          {children}
        </div>
      </div>

      {menu && (
        <Ventana
          titulo={nombre}
          onCerrar={() => setMenu(false)}
          acciones={
            <button type="button" className="btn btn-texto ancho" style={{ color: "var(--tinta-600)" }} onClick={() => setMenu(false)}>
              Cerrar
            </button>
          }
        >
          <div className="opciones-ventana">
            <Link href={editar} className="opcion-ventana" onClick={() => setMenu(false)} autoFocus>
              <Icono nombre="lapiz" tamano={20} />
              Modificar
            </Link>
            {eliminar && (
              <button
                type="button"
                className="opcion-ventana peligro"
                onClick={() => {
                  setMenu(false);
                  setConfirmar(true);
                }}
              >
                <Icono nombre="cerrar" tamano={20} />
                Eliminar
              </button>
            )}
          </div>
        </Ventana>
      )}

      {confirmar && eliminar && <ConfirmarEliminar eliminar={eliminar} alCerrar={() => setConfirmar(false)} />}
    </>
  );
}

function ConfirmarEliminar({ eliminar, alCerrar }: { eliminar: Eliminar; alCerrar: () => void }) {
  const [estado, enviar] = useActionState<EstadoEliminar, FormData>(eliminar.accion, {});
  useEffect(() => {
    if (estado.ok) alCerrar();
  }, [estado, alCerrar]);
  return (
    <Ventana
      titulo={eliminar.titulo}
      onCerrar={alCerrar}
      acciones={
        <form action={enviar} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {Object.entries(eliminar.campos).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <BotonEnviar className="btn btn-peligro" cargando="Eliminando…" pantalla={eliminar.cargando}>
            {eliminar.boton}
          </BotonEnviar>
          <button type="button" className="btn btn-texto ancho" style={{ color: "var(--tinta-600)" }} onClick={alCerrar} autoFocus>
            Cancelar
          </button>
        </form>
      }
    >
      <p style={{ margin: 0 }}>{eliminar.texto}</p>
      <p style={{ margin: 0, fontWeight: 700 }}>Esto no se puede deshacer.</p>
      {estado.error && (
        <p className="aviso aviso-error" role="alert" style={{ margin: 0 }}>
          {estado.error}
        </p>
      )}
    </Ventana>
  );
}
