"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icono } from "./Iconos";

type Barbero = { id: string; nombre: string; foto: string | null; href: string };

// Carrusel horizontal de "Quién te atiende": foto redonda y nombre abajo.
// - Si caben todos, es una sola fila quieta (sin repetir a nadie).
// - Si no caben, se desliza y da la vuelta: después del último sigue el
//   primero, en los dos sentidos. Para eso se pintan tres copias y, al
//   acercarse a una orilla, se brinca a la copia de en medio sin que se note.
const COPIAS = 3;

export function CarruselEquipo({ barberos }: { barberos: Barbero[] }) {
  const pista = useRef<HTMLUListElement>(null);
  const [bucle, setBucle] = useState(false);
  const ancho = useRef(0); // ancho de una vuelta completa (una copia)
  const espera = useRef<number | undefined>(undefined);
  const n = barberos.length;

  // Ancho de una copia: del primero de la copia 1 al primero de la copia 2.
  const medirVuelta = useCallback(() => {
    const el = pista.current;
    if (!el) return 0;
    const hijos = el.children as HTMLCollectionOf<HTMLElement>;
    return hijos.length > n ? hijos[n].offsetLeft - hijos[0].offsetLeft : el.scrollWidth;
  }, [n]);

  // ¿Caben todos? Se revisa al cargar y cada vez que cambia el ancho.
  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    const revisar = () => {
      const unaCopia = bucle ? medirVuelta() : el.scrollWidth - parseFloat(getComputedStyle(el).paddingLeft) - parseFloat(getComputedStyle(el).paddingRight);
      const visible = el.clientWidth - parseFloat(getComputedStyle(el).paddingLeft) - parseFloat(getComputedStyle(el).paddingRight);
      setBucle(n > 1 && unaCopia > visible + 1);
    };
    revisar();
    const observador = new ResizeObserver(revisar);
    observador.observe(el);
    return () => observador.disconnect();
  }, [bucle, medirVuelta, n]);

  // Al activar el bucle, se empieza en la copia de en medio, en el mismo
  // lugar donde estaba el primero: a la vista no cambia nada.
  useLayoutEffect(() => {
    const el = pista.current;
    if (!el || !bucle) return;
    ancho.current = medirVuelta();
    el.scrollLeft = ancho.current;
  }, [bucle, medirVuelta]);

  const recentrar = useCallback(() => {
    const el = pista.current;
    const v = ancho.current;
    if (!el || !v) return;
    if (el.scrollLeft < v * 0.5) el.scrollLeft += v;
    else if (el.scrollLeft > v * 1.5) el.scrollLeft -= v;
  }, []);

  const alDeslizar = () => {
    if (!bucle) return;
    const el = pista.current;
    const v = ancho.current;
    if (!el || !v) return;
    // Muy cerca de una orilla: se brinca ya, para que nunca se acabe.
    if (el.scrollLeft < v * 0.1 || el.scrollLeft > v * (COPIAS - 1) - el.clientWidth * 0.1) recentrar();
    // Si no, se acomoda cuando deja de moverse.
    window.clearTimeout(espera.current);
    espera.current = window.setTimeout(recentrar, 140);
  };

  // Flechas (sobre todo para computadora): avanzan casi una pantalla.
  const mover = (sentido: 1 | -1) => {
    const el = pista.current;
    if (!el) return;
    const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: sentido * Math.max(120, el.clientWidth * 0.8), behavior: suave ? "smooth" : "auto" });
  };

  const copias = bucle ? COPIAS : 1;
  return (
    <div className={`carrusel-equipo${bucle ? " en-bucle" : ""}`}>
      {bucle && (
        <button type="button" className="carrusel-flecha izquierda" onClick={() => mover(-1)} aria-label="Ver anteriores">
          <Icono nombre="atras" tamano={18} />
        </button>
      )}
      <ul ref={pista} className="carrusel-pista" onScroll={alDeslizar}>
        {Array.from({ length: copias }, (_, c) =>
          barberos.map((b) => {
            // Solo la copia de en medio cuenta para lectores de pantalla y teclado.
            const repetido = bucle && c !== 1;
            return (
              <li key={`${c}-${b.id}`} aria-hidden={repetido || undefined}>
                <Link href={b.href} tabIndex={repetido ? -1 : undefined} className="carrusel-barbero">
                  {b.foto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.foto} alt="" className="carrusel-foto" loading={c === 0 ? "eager" : "lazy"} />
                  ) : (
                    <span className="carrusel-foto carrusel-inicial">{b.nombre.charAt(0).toUpperCase()}</span>
                  )}
                  <span className="carrusel-nombre">{b.nombre}</span>
                </Link>
              </li>
            );
          }),
        )}
      </ul>
      {bucle && (
        <button type="button" className="carrusel-flecha derecha" onClick={() => mover(1)} aria-label="Ver siguientes">
          <Icono nombre="siguiente" tamano={18} />
        </button>
      )}
    </div>
  );
}
