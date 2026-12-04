"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Espejo } from "@/components/Logo";
import { TarjetaTrabajo, type DatosTarjeta } from "@/components/TarjetaTrabajo";
import { ResultadoTrabajo, type DatosResultado } from "@/components/ResultadoTrabajo";

export type ItemFeed = DatosTarjeta & DatosResultado;

const CABELLOS = [
  { valor: "lacio", texto: "Lacio" },
  { valor: "ondulado", texto: "Ondulado" },
  { valor: "rizado", texto: "Rizado" },
  { valor: "afro", texto: "Afro" },
];
const ALTOS = [220, 170, 190, 240, 160, 210];
const MAXIMO = 40;

// Trabajos de Descubrir con sus filtros. Los filtros de cabello y servicio se
// aplican aquí mismo, al instante, sin volver a pedir la pantalla.
export function FeedDescubrir({
  trabajos,
  categorias,
  filtroInicial,
  servicioInicial,
  q,
  hayPerfiles,
  children,
}: {
  trabajos: ItemFeed[];
  categorias: { valor: string; texto: string }[];
  filtroInicial: string[];
  servicioInicial?: string;
  q: string;
  hayPerfiles: boolean;
  children?: React.ReactNode;
}) {
  const [filtro, setFiltro] = useState<string[]>(filtroInicial);
  const [servicio, setServicio] = useState<string | undefined>(servicioInicial);

  // La dirección refleja los filtros (para compartir o recargar) sin recargar.
  const recordar = (f: string[], s: string | undefined) => {
    const p = new URLSearchParams(window.location.search);
    if (f.length === 1) p.set("cabello", f[0]);
    else if (f.length === 0) p.set("cabello", "todos");
    else p.delete("cabello");
    if (s) p.set("servicio", s);
    else p.delete("servicio");
    const cadena = p.toString();
    window.history.replaceState(null, "", cadena ? `/inicio?${cadena}` : "/inicio");
  };
  const elegirCabello = (v: string | null) => {
    const f = v === null || (filtro.length === 1 && filtro[0] === v) ? [] : [v];
    setFiltro(f);
    if (v === null) setServicio(undefined);
    recordar(f, v === null ? undefined : servicio);
  };
  const elegirServicio = (v: string) => {
    const s = servicio === v ? undefined : v;
    setServicio(s);
    recordar(filtro, s);
  };

  const visibles = useMemo(
    () => trabajos.filter((t) => (!filtro.length || filtro.includes(t.tipo_cabello)) && (!servicio || t.categoria === servicio)).slice(0, MAXIMO),
    [trabajos, filtro, servicio],
  );
  const columnas = useMemo(() => {
    const cols: ItemFeed[][] = [[], []];
    const alturas = [0, 0];
    visibles.forEach((t, i) => {
      const c = alturas[0] <= alturas[1] ? 0 : 1;
      cols[c].push(t);
      alturas[c] += ALTOS[i % ALTOS.length] + 90;
    });
    return cols;
  }, [visibles]);
  const textoCabello = filtro.map((v) => CABELLOS.find((c) => c.valor === v)?.texto).filter(Boolean).join(" o ");
  const volver = q ? `/inicio?q=${encodeURIComponent(q)}` : "/inicio";

  return (
    <>
      <nav className="chips-equipo" aria-label="Filtrar">
        <button type="button" onClick={() => elegirCabello(null)} className={`chip${!filtro.length && !servicio ? " activo" : ""}`} aria-pressed={!filtro.length && !servicio}>
          Todos
        </button>
        {CABELLOS.map((c) => (
          <button key={c.valor} type="button" onClick={() => elegirCabello(c.valor)} className={`chip${filtro.includes(c.valor) ? " activo" : ""}`} aria-pressed={filtro.includes(c.valor)}>
            {c.texto}
          </button>
        ))}
        <span className="separador-chips" aria-hidden="true" />
        {categorias.map((c) => (
          <button key={c.valor} type="button" onClick={() => elegirServicio(c.valor)} className={`chip${servicio === c.valor ? " activo" : ""}`} aria-pressed={servicio === c.valor}>
            {c.texto}
          </button>
        ))}
      </nav>

      {children}

      <div className="fila-separada" style={{ alignItems: "baseline" }}>
        <h1 className="titulo" style={{ fontSize: 24 }}>
          {q ? `${visibles.length} ${visibles.length === 1 ? "trabajo" : "trabajos"}` : "Cerca de ti"}
        </h1>
        <span className="meta">{q ? `para “${q}”` : textoCabello ? `para cabello ${textoCabello.toLowerCase()}` : "todos los tipos de cabello"}</span>
      </div>

      {visibles.length === 0 && hayPerfiles ? (
        <p className="meta" style={{ margin: 0 }}>Todavía no hay trabajos publicados con “{q}”. Abre su perfil para ver todo lo que tiene.</p>
      ) : visibles.length > 0 && q ? (
        <div className="lista-resultados">
          {visibles.map((t) => (
            <ResultadoTrabajo key={t.id} volver={volver} t={t} />
          ))}
        </div>
      ) : visibles.length > 0 ? (
        <div className="feed">
          {columnas.map((col, c) => (
            <div key={c} className="feed-col">
              {col.map((t, i) => (
                <TarjetaTrabajo key={t.id} alto={ALTOS[(i * 2 + c) % ALTOS.length]} t={t} />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="tarjeta vacio">
          <Espejo tamano={44} />
          <strong>{q ? `No encontramos trabajos para “${q}”.` : filtro.length || servicio ? "Todavía no hay trabajos con esos filtros." : "Todavía no hay trabajos publicados."}</strong>
          <p>
            Estamos sumando barberías y estéticas de Guadalajara. Muy pronto vas a ver aquí trabajos reales cerca de ti, con su precio y quién los hizo.
          </p>
          {(filtro.length > 0 || servicio || q) &&
            (q ? (
              <Link href="/inicio?cabello=todos" className="btn btn-sec">
                Ver todos
              </Link>
            ) : (
              <button type="button" className="btn btn-sec" onClick={() => elegirCabello(null)}>
                Ver todos
              </button>
            ))}
        </div>
      )}
    </>
  );
}
