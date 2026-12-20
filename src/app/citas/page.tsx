import Link from "next/link";
import { redirect } from "next/navigation";
import { BarraClienta } from "@/components/BarraClienta";
import { Espejo } from "@/components/Logo";
import { Encabezado } from "@/components/Encabezado";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { sesionActual } from "@/lib/sesion";
import { enlaceWhatsApp, pesos } from "@/lib/formato";
import { diaLocal, fechaLarga, horaLocal } from "@/lib/tiempo";
import { BotonCancelarCita } from "./BotonCancelarCita";
import { ActualizarEnVivo } from "@/components/ActualizarEnVivo";

export const metadata = { title: "Mis reservaciones · Nura" };
export const dynamic = "force-dynamic";

type MiCita = {
  id: string;
  inicio: string;
  fin: string;
  estado: "por_confirmar" | "confirmada" | "completada" | "cancelada" | "no_asistio";
  precio: number | null;
  descuento: number;
  servicio: string | null;
  estilista: string | null;
  salon: string;
  slug: string;
  colonia: string;
  direccion: string | null;
  whatsapp: string | null;
  cancelada_por?: string | null;
};

const ESTADO: Record<MiCita["estado"], string> = {
  por_confirmar: "Por confirmar",
  confirmada: "Confirmada",
  completada: "Completada",
  cancelada: "Cancelada",
  no_asistio: "No asististe",
};

export default async function Reservas() {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const { supabase, user } = await sesionActual();
  if (!user) redirect("/entrar?volver=%2Fcitas");

  // Solo sus citas y solo datos seguros (sin notas internas de la barbería).
  const { data } = await supabase.rpc("mis_citas");
  const citas = (data ?? []) as MiCita[];
  const ahora = Date.now();
  const proximas = citas.filter((c) => Date.parse(c.fin) >= ahora && (c.estado === "por_confirmar" || c.estado === "confirmada")).reverse();
  const pasadas = citas.filter((c) => !proximas.includes(c));

  const tarjeta = (c: MiCita, proxima: boolean) => {
    const dia = diaLocal(c.inicio);
    const cuando = `${fechaLarga(dia)}, ${horaLocal(c.inicio)}`;
    const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.salon}, ${c.direccion ? `${c.direccion}, ` : ""}${c.colonia}, Guadalajara`)}`;
    return (
      <li key={c.id} className={`mi-cita${proxima ? "" : " pasada"}`}>
        <div className="fila-separada" style={{ alignItems: "flex-start", gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <strong>{c.servicio ?? "Cita"}</strong>
            <span className="meta">
              {cuando}
              {c.estilista ? ` · con ${c.estilista.split(" ")[0]}` : ""}
            </span>
            <span className="meta">
              {c.salon} · {c.colonia}
            </span>
          </div>
          <span className={`estado-cita ${c.estado}`}>{c.estado === "cancelada" && c.cancelada_por === "cliente" ? "La cancelaste" : ESTADO[c.estado]}</span>
        </div>
        {c.precio != null && (
          <span className="mi-cita-precio">
            {pesos(c.precio)}
            {c.descuento > 0 && <small> con cupón</small>}
          </span>
        )}
        {proxima ? (
          <>
          <div className="fila botones-par">
            <a className="btn btn-sec" href={mapa} target="_blank" rel="noreferrer">
              Cómo llegar
            </a>
            {c.whatsapp && (
              <a className="btn btn-sec" href={enlaceWhatsApp(c.whatsapp, `Hola, tengo cita el ${cuando.toLowerCase()} (${c.servicio ?? "cita"}).`)} target="_blank" rel="noreferrer">
                Escribir
              </a>
            )}
          </div>
          {Date.parse(c.inicio) > Date.now() && <BotonCancelarCita id={c.id} servicio={c.servicio ?? "Cita"} cuando={cuando} salon={c.salon} />}
          </>
        ) : (
          <Link className="enlace-suave" style={{ alignSelf: "flex-start" }} href={`/b/${c.slug}/reservar`}>
            Volver a reservar
          </Link>
        )}
      </li>
    );
  };

  return (
    <main className="pantalla">
      <ActualizarEnVivo />
      <div className="contenido">
        <Encabezado titulo="Mis reservaciones" volver="/tu" />
        {citas.length === 0 ? (
          <div className="tarjeta vacio">
            <Espejo tamano={44} />
            <strong>Aún no tienes reservas.</strong>
            <p>Cuando reserves un trabajo, aquí verás la fecha, la dirección y podrás volver a reservar en un toque.</p>
            <Link href="/inicio" className="btn">
              Ver trabajos cerca
            </Link>
          </div>
        ) : (
          <>
            {proximas.length > 0 && (
              <section aria-labelledby="proximas" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <h2 id="proximas" className="etiqueta">Próximas</h2>
                <ul className="mis-citas">{proximas.map((c) => tarjeta(c, true))}</ul>
              </section>
            )}
            {pasadas.length > 0 && (
              <section aria-labelledby="pasadas" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <h2 id="pasadas" className="etiqueta">Anteriores</h2>
                <ul className="mis-citas">{pasadas.map((c) => tarjeta(c, false))}</ul>
              </section>
            )}
          </>
        )}
      </div>
      <BarraClienta activa="citas" />
    </main>
  );
}
