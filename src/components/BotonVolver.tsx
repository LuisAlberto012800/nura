"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icono } from "./Iconos";
import { pantallaAnterior } from "@/lib/historial";

// Flecha de regresar de los encabezados.
// - Si la pantalla anterior es justo a donde lleva, regresa en el historial
//   (igual que el botón de atrás del celular).
// - Si no, la cambia por esa pantalla sin sumar un paso más al historial.
// Así nunca se forma un bucle entre dos pantallas.
export function BotonVolver({ volver, etiqueta }: { volver: string; etiqueta: string }) {
  const router = useRouter();
  const alTocar = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const destino = new URL(volver, window.location.href);
    const anterior = pantallaAnterior();
    if (anterior && new URL(anterior, window.location.href).pathname === destino.pathname && window.history.length > 1) router.back();
    else router.replace(volver);
  };
  return (
    <Link href={volver} className="boton-redondo" aria-label={etiqueta} onClick={alTocar}>
      <Icono nombre="atras" tamano={20} grosor={2} />
    </Link>
  );
}
