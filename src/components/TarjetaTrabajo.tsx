import Link from "next/link";
import { Medalla } from "./Medalla";
import { Verificado } from "./Encabezado";
import { pesos, textoCabello, textoCategoria } from "@/lib/formato";

export type DatosTarjeta = {
  id: string;
  titulo: string | null;
  foto_despues: string;
  foto_antes: string | null;
  tipo_cabello: string;
  categoria: string;
  colonia: string;
  servicio: { nombre: string; precio: number } | null;
  estilista: { id?: string; nombre: string } | null;
  salonNombre?: string;
  salonSlug?: string;
  nivel: number;
  distancia?: string;
};

// Tarjeta de un trabajo en el mosaico: foto, quién, qué, cabello, colonia y precio exacto.
// Toda la tarjeta abre el trabajo, menos el nombre del barbero, que abre su
// perfil (el enlace del trabajo cubre la tarjeta y el del barbero va encima).
export function TarjetaTrabajo({ t, alto, conSalon = true }: { t: DatosTarjeta; alto?: number; conSalon?: boolean }) {
  const barbero = t.estilista?.nombre.split(" ").slice(0, 2).join(" ");
  const perfil = t.estilista?.id && t.salonSlug ? `/b/${t.salonSlug}/e/${t.estilista.id}` : null;
  const salon = conSalon ? t.salonNombre : null;
  const que = t.titulo ?? t.servicio?.nombre ?? textoCategoria(t.categoria);
  return (
    <article className="tarjeta-trabajo">
      <div className="foto" style={alto ? { height: alto } : { aspectRatio: "4 / 5" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={t.foto_despues} alt={`${t.servicio?.nombre ?? textoCategoria(t.categoria)} en cabello ${textoCabello(t.tipo_cabello)?.toLowerCase()}`} loading="lazy" decoding="async" />
        {t.foto_antes && <span className="sello">Antes / Después</span>}
      </div>
      <div className="cuerpo">
        {(barbero || salon) && (
          <span className="autor">
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {barbero && perfil ? (
                <Link href={perfil} className="autor-enlace">
                  {barbero}
                </Link>
              ) : (
                barbero
              )}
              {barbero && salon ? " · " : ""}
              {salon}
            </span>
            {t.nivel > 0 && <Verificado />}
          </span>
        )}
        <Link href={`/t/${t.id}`} className="enlace-trabajo">
          <strong>{que}</strong>
        </Link>
        <span className="meta">
          {textoCabello(t.tipo_cabello)} · {t.distancia ?? t.colonia}
        </span>
        {(t.servicio || t.nivel > 0) && (
          <span className="pie">
            {t.servicio ? <span className="precio">{pesos(t.servicio.precio)}</span> : <span />}
            <Medalla nivel={t.nivel} compacta />
          </span>
        )}
      </div>
    </article>
  );
}
