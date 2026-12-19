"use client";

import { Children, useEffect, useState } from "react";

// Reparte tarjetas en columnas según el ancho de la pantalla:
// 2 en celular, 3 en tableta y hasta 4 en computadora. El orden se lee de
// izquierda a derecha (el primero arriba a la izquierda, el segundo a su lado).
export function Columnas({ children, maximo = 4 }: { children: React.ReactNode; maximo?: number }) {
  const [cuantas, setCuantas] = useState(2);
  useEffect(() => {
    const tableta = window.matchMedia("(min-width: 768px)");
    const compu = window.matchMedia("(min-width: 1100px)");
    const medir = () => setCuantas(Math.min(maximo, compu.matches ? 4 : tableta.matches ? 3 : 2));
    medir();
    tableta.addEventListener("change", medir);
    compu.addEventListener("change", medir);
    return () => {
      tableta.removeEventListener("change", medir);
      compu.removeEventListener("change", medir);
    };
  }, [maximo]);

  const piezas = Children.toArray(children);
  const cols: React.ReactNode[][] = Array.from({ length: cuantas }, () => []);
  piezas.forEach((p, i) => cols[i % cuantas].push(p));
  return (
    <div className="feed" style={{ gridTemplateColumns: `repeat(${cuantas}, minmax(0, 1fr))` }}>
      {cols.map((col, c) => (
        <div key={c} className="feed-col">
          {col}
        </div>
      ))}
    </div>
  );
}
