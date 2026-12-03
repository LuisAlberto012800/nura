import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Icono } from "@/components/Iconos";
import { Regresar } from "@/components/Regresar";
import { Verificado } from "@/components/Encabezado";
import { BotonSeguir } from "@/components/BotonSeguir";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { sesionActual } from "@/lib/sesion";
import { seguidoresDe } from "@/lib/social";
import { salonPorSlug } from "@/lib/publico";
import { medallaSalon, medallaTrabajo } from "@/lib/medallas";
import { textoCabello, textoCategoria } from "@/lib/formato";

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

// Perfil público de un barbero: su trabajo, sus seguidores y reservar con él.
export default async function PerfilBarbero({ params }: { params: Promise<{ slug: string; id: string }> }) {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const { slug, id } = await params;
  const [{ supabase, salon }, { user }] = await Promise.all([salonPorSlug(slug), sesionActual()]);
  if (!salon) notFound();

  const [{ data: dEstilista }, { data: dTrabajos }, social] = await Promise.all([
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
  ]);
  if (!dEstilista) notFound();
  const e = dEstilista as Estilista;
  const trabajos = (dTrabajos ?? []) as unknown as Trabajo[];
  const nivel = medallaSalon(salon);
  const confirmados = trabajos.filter((t) => t.confirmacion === "con_nombre" || t.confirmacion === "sin_nombre").length;
  const primero = e.nombre.split(" ")[0];

  return (
    <main className="pantalla">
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

        <header className="perfil-barbero">
          {e.foto_url ? (
            <span className="avatar-foto perfil-foto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={e.foto_url} alt={e.nombre} />
            </span>
          ) : (
            <span className="avatar perfil-foto">{e.nombre.charAt(0).toUpperCase()}</span>
          )}
          <div style={{ minWidth: 0 }}>
            <h1 className="titulo nombre-salon" style={{ fontSize: 26 }}>
              {e.nombre}
              {nivel >= 2 && <Verificado />}
            </h1>
            <Link href={`/b/${slug}`} className="meta enlace-salon">
              {salon.nombre} · {salon.colonia}
            </Link>
          </div>
        </header>

        {social.disponible && <BotonSeguir salonId={salon.id} estilistaId={e.id} siguiendo={social.sigo(e.id)} seguidores={social.total(e.id)} volver={`/b/${slug}/e/${e.id}`} nombre={e.nombre} />}

        <div className="estadisticas">
          <div>
            <strong>{trabajos.length}</strong>
            <span>trabajos</span>
          </div>
          <div>
            <strong>{confirmados}</strong>
            <span>confirmados</span>
          </div>
          <div>
            <strong>{new Set(e.horarios.map((h) => h.dia)).size}</strong>
            <span>días a la semana</span>
          </div>
        </div>

        {e.especialidades.length > 0 && (
          <div className="fila" style={{ gap: 8, flexWrap: "wrap" }}>
            {e.especialidades.map((x) => (
              <span key={x} className="pastilla">
                {x}
              </span>
            ))}
          </div>
        )}

        {e.acerca && (
          <section aria-labelledby="acerca" className="tarjeta" style={{ gap: 8 }}>
            <h2 id="acerca" className="etiqueta">Acerca de mí</h2>
            <p style={{ margin: 0, whiteSpace: "pre-line", lineHeight: 1.55 }}>{e.acerca}</p>
          </section>
        )}

        <section aria-labelledby="portafolio" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="seccion-titulo">
            <h2 id="portafolio">Su trabajo</h2>
          </div>
          {trabajos.length > 0 ? (
            <div className="portafolio">
              {trabajos.map((t) => (
                <Link key={t.id} href={`/t/${t.id}`} aria-label={`${t.servicio?.nombre ?? textoCategoria(t.categoria)} en cabello ${textoCabello(t.tipo_cabello)?.toLowerCase()}`}>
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
          ) : (
            <p className="meta" style={{ margin: 0 }}>{primero} todavía no sube trabajos.</p>
          )}
        </section>

        {salon.publicado && e.horarios.length > 0 && (
          <div className="accion-fija">
            <Link className="btn" href={`/b/${slug}/reservar?e=${e.id}`}>
              Reservar con {primero}
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
