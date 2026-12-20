import Link from "next/link";
import { BotonGuardar } from "./BotonGuardar";
import { Medalla } from "./Medalla";
import { duracionTexto, pesos, textoCabello, textoCategoria } from "@/lib/formato";

export type DatosResultado = {
  id: string;
  salon_id: string;
  titulo: string | null;
  foto_despues: string;
  tipo_cabello: string;
  categoria: string;
  duracion_min: number | null;
  colonia: string;
  servicio: { id: string; nombre: string; precio: number } | null;
  salon: { nombre: string; slug: string } | null;
  estilista: { id: string; nombre: string } | null;
  distancia?: string;
  nivel: number;
  productos: string[];
  guardado: boolean;
};

// Un resultado de búsqueda: foto a la izquierda; quién, qué, cabello, precio y productos a la derecha.
export function ResultadoTrabajo({ t, volver }: { t: DatosResultado; volver: string }) {
  const que = t.titulo ?? t.servicio?.nombre ?? textoCategoria(t.categoria) ?? "Trabajo";
  const quien = t.estilista?.nombre ?? t.salon?.nombre ?? "";
  const reservar = t.salon
    ? `/b/${t.salon.slug}/reservar?${new URLSearchParams({ ...(t.servicio ? { servicio: t.servicio.id } : {}), ...(t.estilista ? { e: t.estilista.id } : {}) })}`
    : `/t/${t.id}`;
  return (
    <article className="resultado">
      <div className="resultado-lado">
        <Link href={`/t/${t.id}`} className="resultado-foto" aria-label={`Ver ${que}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={t.foto_despues} alt="" loading="lazy" />
        </Link>
        {t.nivel > 0 && <Medalla nivel={t.nivel} compacta />}
      </div>
      <div className="resultado-cuerpo">
        <div className="resultado-cabeza">
          <span style={{ minWidth: 0 }}>
            <span className="resultado-por">
              Por:{" "}
              {t.salon ? (
                <Link href={t.estilista ? `/b/${t.salon.slug}/e/${t.estilista.id}` : `/b/${t.salon.slug}`} className="autor-enlace">
                  <strong>{quien}</strong>
                </Link>
              ) : (
                <strong>{quien}</strong>
              )}
            </span>
            <span className="meta">{[t.distancia ? t.distancia.replace(/^a /, "A ") : null, t.salon && t.estilista ? t.salon.nombre : null, t.colonia].filter(Boolean).join(" · ")}</span>
          </span>
          <BotonGuardar trabajoId={t.id} salonId={t.salon_id} guardado={t.guardado} volver={volver} clase="boton-estrella" />
        </div>
        <Link href={`/t/${t.id}`} className="resultado-que">
          {que}
        </Link>
        <span className="resultado-dato">
          Cabello {textoCabello(t.tipo_cabello)?.toLowerCase()}
          {t.duracion_min ? ` · ${duracionTexto(t.duracion_min)}` : ""}
          {t.servicio ? (
            <>
              {" · "}
              <b>{pesos(t.servicio.precio)}</b>
            </>
          ) : null}
        </span>
        {t.productos.length > 0 && (
          <div className="resultado-productos">
            <span>Productos utilizados:</span>
            <ul>
              {t.productos.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        )}
        <hr />
        <Link href={reservar} className="btn btn-chico resultado-reservar">
          Reservar
        </Link>
      </div>
    </article>
  );
}
