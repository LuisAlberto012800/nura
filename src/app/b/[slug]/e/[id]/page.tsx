import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Icono } from "@/components/Iconos";
import { Regresar } from "@/components/Regresar";
import { Verificado } from "@/components/Encabezado";
import { BotonSeguir } from "@/components/BotonSeguir";
import { Medalla } from "@/components/Medalla";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { sesionActual } from "@/lib/sesion";
import { seguidoresDe } from "@/lib/social";
import { salonDelUsuario } from "@/lib/salon";
import { esSupervisor, vistaElegida } from "@/lib/supervisor";
import { salonPorSlug } from "@/lib/publico";
import { medallaSalon, medallaTrabajo } from "@/lib/medallas";
import { enlaceWhatsApp, telefonoTexto, textoCabello, textoCategoria } from "@/lib/formato";
import { BarraClienta } from "@/components/BarraClienta";

export const dynamic = "force-dynamic";

type Estilista = { id: string; nombre: string; foto_url: string | null; especialidades: string[]; acerca?: string | null; horarios: { dia: number }[] };
type Trabajo = { id: string; foto_despues: string; tipo_cabello: string; categoria: string; confirmacion: string; medalla_cliente: number | null; servicio: { nombre: string } | null };

export async function generateMetadata({ params }: { params: Promise<{ slug: string; id: string }> }): Promise<Metadata> {
  if (!supabaseConfigurado) return { title: "Nura" };
  const { slug, id } = await params;
  const { supabase, salon } = await salonPorSlug(slug);
  if (!salon) return { title: "Nura" };
  const { data } = await supabase.from("estilistas").select("nombre").eq("id", id).eq("salon_id", salon.id).maybeSingle();
  return { title: data ? `${data.nombre} · ${salon.nombre} · Nura` : "Nura" };
}

// Mapa de OpenStreetMap (gratis, sin llave) centrado en la barbería.
function enlaceMapa(lat: number, lng: number) {
  const d = 0.004;
  const caja = [lng - d, lat - d * 1.4, lng + d, lat + d * 1.4].map((n) => n.toFixed(5)).join(",");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${caja}&layer=mapnik&marker=${lat}%2C${lng}`;
}

// Perfil público de un barbero: foto, acerca de mí, contacto, ubicación y sus trabajos por servicio.
export default async function PerfilBarbero({ params }: { params: Promise<{ slug: string; id: string }> }) {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const { slug, id } = await params;
  const [{ supabase, salon }, { user }] = await Promise.all([salonPorSlug(slug), sesionActual()]);
  if (!salon) notFound();

  const [{ data: dEstilista }, { data: dTrabajos }, social, { data: dUbicacion }] = await Promise.all([
    supabase.from("estilistas").select("*, horarios(dia)").eq("id", id).eq("salon_id", salon.id).eq("activo", true).maybeSingle(),
    supabase
      .from("trabajos")
      .select("id, foto_despues, tipo_cabello, categoria, confirmacion, medalla_cliente, servicio:servicios(nombre)")
      .eq("salon_id", salon.id)
      .eq("estilista_id", id)
      .eq("publicado", true)
      .order("creado_en", { ascending: false })
      .limit(60),
    seguidoresDe(supabase, salon.id, user),
    // lat/lng llegan con la actualización 0008; sin ella simplemente no hay mapa.
    supabase.from("salones").select("lat, lng").eq("id", salon.id).maybeSingle(),
  ]);
  if (!dEstilista) notFound();
  const e = dEstilista as Estilista;
  const trabajos = (dTrabajos ?? []) as unknown as Trabajo[];
  const nivel = medallaSalon(salon);
  const primero = e.nombre.split(" ")[0];
  const ubicacion = dUbicacion as { lat: number | null; lng: number | null } | null;
  const hayMapa = ubicacion?.lat != null && ubicacion?.lng != null;
  const comoLlegar = hayMapa
    ? `https://www.google.com/maps/search/?api=1&query=${ubicacion!.lat},${ubicacion!.lng}`
    : salon.direccion
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${salon.direccion}, ${salon.colonia}, Guadalajara, Jal.`)}`
      : null;
  const puedeReservar = salon.publicado && e.horarios.length > 0;

  // Trabajos agrupados por servicio, como un portafolio por secciones.
  const grupos = new Map<string, Trabajo[]>();
  for (const t of trabajos) {
    const clave = t.servicio?.nombre ?? textoCategoria(t.categoria) ?? "Otros";
    grupos.set(clave, [...(grupos.get(clave) ?? []), t]);
  }

  // "Seguir" lo ve quien entra como usuario. El equipo de esta barbería no se
  // sigue a sí mismo (el supervisor en vista de usuario sí ve el botón).
  const suSalon = user ? await salonDelUsuario(supabase, user.id) : null;
  const vistaUsuario = !!user && esSupervisor(user.email) && (await vistaElegida()) === "usuario";
  const puedeSeguir = !suSalon || suSalon.id !== salon.id || vistaUsuario;
  const seguidores = social.total(e.id);
  const conteoTrabajos = (
    <span className="seguidores">
      <strong>{trabajos.length}</strong> {trabajos.length === 1 ? "trabajo" : "trabajos"}
    </span>
  );
  const conteoSeguidores = (
    <span className="seguidores">
      <strong>{seguidores.toLocaleString("es-MX")}</strong> {seguidores === 1 ? "seguidor" : "seguidores"}
    </span>
  );

  return (
    <main className="pantalla ancha">
      <div className="contenido" style={{ gap: 18 }}>
        <div className="fila-separada">
          <Regresar respaldo={`/b/${slug}`} clase="boton-redondo" />
          <a
            className="boton-redondo"
            aria-label="Compartir por WhatsApp"
            href={`https://wa.me/?text=${encodeURIComponent(`Mira el trabajo de ${e.nombre} en ${salon.nombre}, en Nura.`)}`}
            target="_blank"
            rel="noreferrer"
          >
            <Icono nombre="compartir" tamano={20} />
          </a>
        </div>

        <div className="perfil-dos">
          {/* Columna izquierda: foto, reservar, contacto y ubicación */}
          <aside className="perfil-lado">
            {e.foto_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="perfil-retrato" src={e.foto_url} alt={e.nombre} />
            ) : (
              <span className="perfil-retrato sin-foto" aria-hidden="true">
                {e.nombre.charAt(0).toUpperCase()}
              </span>
            )}
            {nivel > 0 && (
              <span style={{ alignSelf: "center" }}>
                <Medalla nivel={nivel} />
              </span>
            )}
            {puedeReservar && (
              <Link className="btn btn-chico" href={`/b/${slug}/reservar?e=${e.id}`}>
                Reservar
              </Link>
            )}

            <dl className="perfil-datos">
              <div>
                <dt>Barbería</dt>
                <dd>
                  <Link href={`/b/${slug}`}>{salon.nombre}</Link>
                </dd>
              </div>
              {salon.whatsapp && (
                <div>
                  <dt>Contacto</dt>
                  <dd>
                    <a href={enlaceWhatsApp(salon.whatsapp, `Hola, vi el perfil de ${e.nombre} en Nura.`)} target="_blank" rel="noreferrer">
                      {telefonoTexto(salon.whatsapp)}
                    </a>
                  </dd>
                </div>
              )}
              <div>
                <dt>Ubicación</dt>
                <dd>
                  {salon.direccion ? `${salon.direccion}, ` : ""}
                  {salon.colonia}, Guadalajara, Jal.
                </dd>
              </div>
            </dl>

            {hayMapa && (
              <iframe className="perfil-mapa" title={`Mapa de ${salon.nombre}`} src={enlaceMapa(ubicacion!.lat!, ubicacion!.lng!)} loading="lazy" referrerPolicy="no-referrer" />
            )}
            {comoLlegar && (
              <a className="enlace-mapa" href={comoLlegar} target="_blank" rel="noreferrer">
                <Icono nombre="ubicacion" tamano={16} />
                Cómo llegar
              </a>
            )}
          </aside>

          {/* Columna derecha: nombre, seguidores, acerca de mí y trabajos */}
          <div className="perfil-principal">
            <header style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <h1 className="titulo nombre-salon" style={{ fontSize: 22 }}>
                {e.nombre}
                {nivel >= 2 && <Verificado />}
              </h1>
              <Link href={`/b/${slug}`} className="meta enlace-salon">
                {salon.nombre} · {salon.colonia}
              </Link>
            </header>

            {puedeSeguir ? (
              <BotonSeguir salonId={salon.id} estilistaId={e.id} siguiendo={social.sigo(e.id)} seguidores={seguidores} volver={`/b/${slug}/e/${e.id}`} nombre={e.nombre} antes={conteoTrabajos} />
            ) : (
              <div className="seguir">
                {conteoTrabajos}
                {conteoSeguidores}
              </div>
            )}

            {e.especialidades.length > 0 && (
              <div className="fila" style={{ gap: 6, flexWrap: "wrap" }}>
                {e.especialidades.map((x) => (
                  <span key={x} className="pastilla">
                    {x}
                  </span>
                ))}
              </div>
            )}

            {e.acerca && <p className="perfil-acerca">{e.acerca}</p>}

            <hr className="perfil-divisor" />

            <section aria-labelledby="trabajos" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <h2 id="trabajos" className="perfil-seccion">Trabajos realizados</h2>
              {grupos.size === 0 && <p className="meta" style={{ margin: 0 }}>{primero} todavía no sube trabajos.</p>}
              {[...grupos].map(([servicio, lista]) => (
                <div key={servicio} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <h3 className="perfil-grupo">
                    {servicio} <span>{lista.length}</span>
                  </h3>
                  <div className="fila-trabajos">
                    {lista.map((t) => (
                      <Link key={t.id} href={`/t/${t.id}`} aria-label={`${servicio} en cabello ${textoCabello(t.tipo_cabello)?.toLowerCase()}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={t.foto_despues} alt="" loading="lazy" />
                        {medallaTrabajo(nivel, t.medalla_cliente, t.confirmacion) > 0 && (
                          <span className="check-galeria" aria-hidden="true">
                            <Icono nombre="check" tamano={12} grosor={3} />
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          </div>
        </div>
      </div>
      <BarraClienta activa="inicio" soloEscritorio />
    </main>
  );
}
