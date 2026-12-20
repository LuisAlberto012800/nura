import Link from "next/link";
import { notFound } from "next/navigation";
import { Espejo } from "@/components/Logo";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { salonPorSlug } from "@/lib/publico";
import { duracionTexto, enlaceWhatsApp, pesos } from "@/lib/formato";
import { aInstante, esDiaValido, fechaLarga } from "@/lib/tiempo";
import { BarraClienta } from "@/components/BarraClienta";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cita apartada · Nura" };

export default async function Listo({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const { slug } = await params;
  const sp = await searchParams;
  const { supabase, salon } = await salonPorSlug(slug);
  if (!salon || !esDiaValido(sp.d) || !/^\d{2}:\d{2}$/.test(sp.h ?? "")) notFound();

  const [{ data: servicio }, { data: estilista }, { data: foto }] = await Promise.all([
    supabase.from("servicios").select("nombre, precio, duracion_min").eq("id", sp.s ?? "").eq("salon_id", salon.id).maybeSingle(),
    supabase.from("estilistas").select("nombre").eq("id", sp.e ?? "").eq("salon_id", salon.id).maybeSingle(),
    supabase.from("trabajos").select("foto_despues").eq("salon_id", salon.id).eq("servicio_id", sp.s ?? "").eq("publicado", true).limit(1).maybeSingle(),
  ]);
  const dia = fechaLarga(sp.d).split(",")[0];
  const cuando = `${fechaLarga(sp.d).toLowerCase()} a las ${sp.h}`;
  const nombre = (sp.n ?? "").slice(0, 40);
  const codigo = (sp.c ?? "").replace(/[^A-Z0-9]/g, "").slice(0, 20);
  const total = servicio && codigo && /^\d+$/.test(sp.t ?? "") ? Math.min(servicio.precio, Number(sp.t)) : servicio?.precio;
  const direccion = `${salon.direccion ? `${salon.direccion}, ` : ""}${salon.colonia}, Guadalajara`;
  const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(direccion)}`;
  const calendario = `/api/calendario?${new URLSearchParams({
    t: `${servicio?.nombre ?? "Cita"}${estilista ? ` con ${estilista.nombre.split(" ")[0]}` : ""} · ${salon.nombre}`,
    i: aInstante(sp.d, sp.h as string),
    m: String(servicio?.duracion_min ?? 60),
    l: `${salon.nombre}, ${direccion}`,
  })}`;

  return (
    <main className="pantalla">
      <div className="contenido" style={{ gap: 18 }}>
        <div className="reserva-lista">
          <span className="circulo-listo" aria-hidden="true">
            <Espejo tamano={44} />
          </span>
          <h1 className="titulo">
            Listo. {dia} {Number(sp.d.slice(8))}, {sp.h}
            {estilista ? `, con ${estilista.nombre.split(" ")[0]}` : ""}.
          </h1>
          <p className="subtitulo" style={{ margin: 0 }}>{salon.nombre} te confirma por WhatsApp.</p>
        </div>

        <div className="tarjeta" style={{ gap: 12 }}>
          <div className="resumen-miniatura">
            <span className="mini" style={{ width: 52, height: 64 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {foto?.foto_despues && <img src={foto.foto_despues} alt="" />}
            </span>
            <span>
              <p style={{ fontSize: 15, fontWeight: 800 }}>
                {servicio?.nombre ?? "Cita"}
                {servicio ? ` · ${duracionTexto(servicio.duracion_min)}` : ""}
              </p>
              <p style={{ fontSize: 13, color: "var(--tinta-600)", marginTop: 3 }}>
                {estilista ? `${estilista.nombre} · ` : ""}
                {salon.nombre}
              </p>
            </span>
          </div>
          <span className="meta" style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {salon.direccion ? `${salon.direccion} · ` : ""}
            {salon.colonia}
          </span>
          {servicio && total != null && (
            <div className="fila-separada" style={{ borderTop: "1px solid var(--borde-100)", paddingTop: 12 }}>
              <span style={{ fontSize: 14, color: "var(--tinta-600)" }}>
                Pagas en la barbería
                {total < servicio.precio && (
                  <small style={{ display: "block", fontSize: 12, color: "var(--exito-500)", fontWeight: 700 }}>
                    Cupón {codigo}: antes {pesos(servicio.precio)}
                  </small>
                )}
              </span>
              <span className="precio" style={{ fontSize: 18 }}>{pesos(total)}</span>
            </div>
          )}
        </div>

        <div className="fila botones-par">
          <a className="btn btn-sec" href={calendario}>
            Agregar al calendario
          </a>
          <a className="btn btn-sec" href={mapa} target="_blank" rel="noreferrer">
            Cómo llegar
          </a>
        </div>
        {salon.whatsapp && (
          <a
            className="enlace-suave"
            href={enlaceWhatsApp(salon.whatsapp, `Hola, soy ${nombre}. Acabo de reservar ${servicio?.nombre.toLowerCase() ?? "una cita"} el ${cuando} en Nura.`)}
            target="_blank"
            rel="noreferrer"
          >
            Avisar a {salon.nombre} por WhatsApp
          </a>
        )}

        <div className="accion-fija">
          <Link className="btn" href="/citas">
            Ver mis reservas
          </Link>
        </div>
      </div>
      <BarraClienta activa="tu" soloEscritorio />
    </main>
  );
}
