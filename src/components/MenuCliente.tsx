"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { salir } from "@/app/tu/acciones";
import { Icono, type NombreIcono } from "./Iconos";

type Fila = { href: string; texto: string; icono: NombreIcono; detalle?: string; accion?: boolean };

const CON_CUENTA: (Fila | null)[] = [
  { href: "/tu/perfil", texto: "Mi perfil", icono: "usuario", detalle: "Mi cabello" },
  { href: "/citas", texto: "Mis reservaciones", icono: "agenda" },
  { href: "/citas#pasadas", texto: "Mi historial", icono: "historial" },
  { href: "/tu/guardados", texto: "Mis favoritos", icono: "estrella" },
  { href: "/tu/seguidos", texto: "Mis seguidos", icono: "seguidos" },
  { href: "/tu/tarjetas", texto: "Mis tarjetas de lealtad", icono: "regalo" },
  { href: "/chats", texto: "Mis mensajes", icono: "mensaje" },
  null,
  { href: "/unirme", texto: "Trabajo en una barbería", icono: "clientes", detalle: "Únete a su equipo en Nura" },
  { href: "/alta", texto: "Soy estilista: abrir cuenta profesional", icono: "camara", accion: true },
];

const SIN_CUENTA: (Fila | null)[] = [
  { href: "/entrar?volver=%2Finicio", texto: "Entrar o crear cuenta", icono: "usuario", detalle: "Para reservar, guardar favoritos y seguir barberos" },
  null,
  { href: "/alta", texto: "Soy estilista: abrir cuenta profesional", icono: "camara", accion: true },
];

// Menú hamburguesa de quien busca servicio: su perfil, reservaciones, historial y favoritos.
export function MenuCliente({ nombre }: { nombre: string | null }) {
  const [abierto, setAbierto] = useState(false);
  const ruta = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  const filas = nombre === null ? SIN_CUENTA : CON_CUENTA;

  useEffect(() => setAbierto(false), [ruta]);
  useEffect(() => {
    if (!abierto) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>("button, a")?.focus();
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = antes;
      window.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  return (
    <>
      <button type="button" className="boton-menu-cliente" aria-label="Abrir menú" aria-expanded={abierto} aria-haspopup="dialog" onClick={() => setAbierto(true)}>
        <Icono nombre="menu" tamano={22} />
      </button>
      {abierto &&
        createPortal(
          <div className="velo velo-menu" role="presentation" onClick={() => setAbierto(false)}>
            <div ref={panel} className="cajon cajon-cliente" role="dialog" aria-modal="true" aria-label="Menú" onClick={(e) => e.stopPropagation()}>
              <div className="cajon-cabeza">
                <span style={{ minWidth: 0 }}>
                  <strong>{nombre ?? "Hola"}</strong>
                </span>
                <button type="button" className="cajon-cerrar" aria-label="Cerrar menú" onClick={() => setAbierto(false)}>
                  <Icono nombre="cerrar" tamano={20} />
                </button>
              </div>
              <nav aria-label="Menú">
                <ul className="lista-menu">
                  {filas.map((f, i) =>
                    f === null ? (
                      <li key={`sep${i}`} className="separador-menu" aria-hidden="true" />
                    ) : (
                      <li key={f.href}>
                        <Link href={f.href} aria-current={ruta === f.href ? "page" : undefined} className={f.accion ? "accion" : undefined}>
                          <Icono nombre={f.icono} tamano={22} />
                          <span style={{ flex: 1, minWidth: 0 }}>
                            {f.texto}
                            {f.detalle && <small>{f.detalle}</small>}
                          </span>
                        </Link>
                      </li>
                    ),
                  )}
                  {nombre !== null && (
                    <>
                      <li className="separador-menu" aria-hidden="true" />
                      <li>
                        <form action={salir}>
                          <button type="submit">
                            <Icono nombre="salir" tamano={22} />
                            <span>Salir</span>
                          </button>
                        </form>
                      </li>
                    </>
                  )}
                </ul>
              </nav>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
