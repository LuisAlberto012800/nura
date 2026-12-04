import Link from "next/link";
import { seguidoresDe } from "@/lib/social";
import { BarraBarberia } from "@/components/BarraBarberia";
import { BotonCopiar } from "@/components/BotonCopiar";
import { Icono } from "@/components/Iconos";
import { Medalla } from "@/components/Medalla";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { contextoBarberia } from "@/lib/sesion";
import { medallaSalon, NOMBRE_MEDALLA, SIGUIENTE_PASO } from "@/lib/medallas";
import { urlBase } from "@/lib/url";
import { salir } from "../hoy/acciones";
import { cambiarPublicacion } from "./acciones";

export const metadata = { title: "Cuenta · Nura" };
export const dynamic = "force-dynamic";

export default async function Cuenta() {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const { supabase, salon } = await contextoBarberia();
  if (salon.rol === "estilista") return <CuentaBarbero salonId={salon.id} nombre={salon.nombre} slug={salon.slug} />;
  const [{ data: verif }, { count: servicios }, { count: horarios }, { count: trabajos }, { count: confirmados }, { count: equipo }] = await Promise.all([
    supabase.from("salones").select("whatsapp, local_verificado_en, identidad_verificada_en, creado_en").eq("id", salon.id).single(),
    supabase.from("servicios").select("id", { count: "exact", head: true }).eq("salon_id", salon.id).eq("activo", true),
    supabase.from("horarios").select("id", { count: "exact", head: true }).eq("salon_id", salon.id),
    supabase.from("trabajos").select("id", { count: "exact", head: true }).eq("salon_id", salon.id),
    supabase.from("trabajos").select("id", { count: "exact", head: true }).eq("salon_id", salon.id).in("confirmacion", ["con_nombre", "sin_nombre"]),
    supabase.from("estilistas").select("id", { count: "exact", head: true }).eq("salon_id", salon.id).eq("activo", true),
  ]);
  const nivel = verif ? medallaSalon(verif, confirmados ?? 0) : 0;
  const enlace = `${await urlBase()}/b/${salon.slug}`;
  const social = await seguidoresDe(supabase, salon.id, null);
  const puedePublicar = (servicios ?? 0) > 0 && (horarios ?? 0) > 0;
  const falta = !servicios ? "Agrega al menos un servicio para publicar." : !horarios ? "Pon el horario de tu equipo para publicar." : null;

  const fila = (href: string, texto: string, detalle?: string) => (
    <li>
      <Link href={href} className="fila-cliente">
        <span className="servicio-info">
          <strong style={{ color: "var(--tinta-900)" }}>{texto}</strong>
          {detalle && <span className="meta">{detalle}</span>}
        </span>
        <Icono nombre="siguiente" tamano={16} />
      </Link>
    </li>
  );

  return (
    <main className="pantalla">
      <div className="contenido">
        <div>
          <h1 className="titulo">{salon.nombre}</h1>
          <p className="subtitulo">
            {salon.colonia}
            {social.disponible && (
              <>
                {" · "}
                <strong style={{ color: "var(--tinta-900)" }}>{social.total("salon")}</strong> {social.total("salon") === 1 ? "seguidor" : "seguidores"}
              </>
            )}
          </p>
        </div>

        <section className="tarjeta" aria-labelledby="tu-pagina">
          <form action={cambiarPublicacion} className="fila-separada">
            <input type="hidden" name="publicar" value={salon.publicado ? "no" : "si"} />
            <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <strong id="tu-pagina">{salon.publicado ? "Tu página está publicada" : "Tu página está oculta"}</strong>
              <span className="meta">{salon.publicado ? "Te encuentran en Descubrir y reservan en línea." : falta ?? "Publícala para recibir reservas."}</span>
            </span>
            <button
              type="submit"
              className={`interruptor${salon.publicado ? " encendido" : ""}`}
              role="switch"
              aria-checked={salon.publicado}
              aria-label={salon.publicado ? "Ocultar mi página" : "Publicar mi página"}
              disabled={!salon.publicado && !puedePublicar}
            />
          </form>
          <p className="enlace-pagina">{enlace.replace(/^https?:\/\//, "")}</p>
          <div className="fila" style={{ gap: 8 }}>
            <Link className="btn btn-sec" href={`/b/${salon.slug}`}>
              Ver
            </Link>
            <BotonCopiar texto={enlace} etiqueta="Copiar" />
            <a className="btn btn-sec" href={`https://wa.me/?text=${encodeURIComponent(`Reserva conmigo en ${salon.nombre}: ${enlace}`)}`} target="_blank" rel="noreferrer">
              Compartir
            </a>
          </div>
        </section>

        <section className="tarjeta" style={{ gap: 6 }} aria-label="Medalla">
          <div className="fila-separada">
            <span className="etiqueta">Medalla</span>
            <Medalla nivel={nivel} />
          </div>
          <p style={{ margin: 0, fontSize: 14, color: "var(--tinta-600)" }}>
            {nivel < 4 ? `Siguiente, ${NOMBRE_MEDALLA[nivel + 1].toLowerCase()}: ${SIGUIENTE_PASO[nivel]}` : SIGUIENTE_PASO[4]}
          </p>
          <span className="meta">Cada trabajo lleva la medalla más baja entre la tuya y la de tu cliente.</span>
        </section>

        <h2 className="etiqueta" style={{ marginBottom: -8 }}>Tu negocio</h2>
        <ul className="lista-servicios">
          {fila("/trabajos", "Portafolio", `${trabajos ?? 0} subidos · ${confirmados ?? 0} confirmados`)}
          {fila("/agenda", "Agenda", "La semana de cada barbero y sus horas libres")}
          {fila("/clientes", "Clientes", "Historial, notas e importar tu lista")}
          {fila("/servicios", "Servicios y precios", `${servicios ?? 0} activos`)}
          {fila("/equipo", "Equipo y horarios", `${equipo ?? 0} ${equipo === 1 ? "persona" : "personas"}`)}
        </ul>

        <h2 className="etiqueta" style={{ marginBottom: -8 }}>Para atraer clientes</h2>
        <ul className="lista-servicios">
          {fila("/cupones", "Cupones", "Descuentos en porcentaje o en pesos")}
          {fila("/lealtad", "Tarjeta de lealtad", "Sellos por asistencia y beneficios")}
          {fila("/complementos", "Complementos", "Insights, bot de WhatsApp, chat y vacantes")}
        </ul>

        <h2 className="etiqueta" style={{ marginBottom: -8 }}>Tu cuenta</h2>
        <ul className="lista-servicios">
          {fila("/cuenta/perfil", "Mi perfil", "Tu foto, tu horario y acerca de mí")}
          {fila("/cuenta/datos", "Datos de tu barbería", "Portada, nombre, dirección, WhatsApp")}
        </ul>

        <a className="btn btn-sec" href="/api/respaldo" download>
          <Icono nombre="descargar" tamano={18} />
          Descargar respaldo
        </a>
        <p className="meta" style={{ margin: "-6px 0 0", textAlign: "center" }}>Hazlo cada lunes. El plan gratis no guarda copias.</p>

        <form action={salir} style={{ alignSelf: "center" }}>
          <button type="submit" className="btn btn-texto" style={{ color: "var(--tinta-600)" }}>
            Cerrar sesión
          </button>
        </form>
      </div>
      <BarraBarberia activa="cuenta" />
    </main>
  );
}

// Cuenta del barbero que trabaja en una barbería: su perfil y sus trabajos.
// Precios, horarios y datos de la barbería los maneja el encargado.
async function CuentaBarbero({ salonId, nombre, slug }: { salonId: string; nombre: string; slug: string }) {
  const { supabase, user } = await contextoBarberia();
  const { data: yo } = await supabase.from("estilistas").select("id, nombre, foto_url").eq("salon_id", salonId).eq("usuario_id", user.id).maybeSingle();
  const [{ count: trabajos }, social] = await Promise.all([
    yo ? supabase.from("trabajos").select("id", { count: "exact", head: true }).eq("salon_id", salonId).eq("estilista_id", yo.id) : Promise.resolve({ count: 0 }),
    seguidoresDe(supabase, salonId, null),
  ]);
  return (
    <main className="pantalla">
      <div className="contenido">
        <div className="fila" style={{ gap: 14 }}>
          <Link href="/cuenta/perfil" className="avatar-foto" style={{ width: 64, height: 64 }} aria-label="Cambiar mi foto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {yo?.foto_url ? <img src={yo.foto_url} alt="" /> : <span className="avatar" style={{ width: 64, height: 64 }}>{(yo?.nombre ?? "N").charAt(0).toUpperCase()}</span>}
          </Link>
          <div style={{ minWidth: 0 }}>
            <h1 className="titulo" style={{ fontSize: 24 }}>{yo?.nombre ?? "Tu cuenta"}</h1>
            <p className="subtitulo" style={{ margin: 0 }}>
              Barbero en {nombre}
              {social.disponible && yo && ` · ${social.total(yo.id)} ${social.total(yo.id) === 1 ? "seguidor" : "seguidores"}`}
            </p>
          </div>
        </div>
        <ul className="lista-servicios">
          <li>
            <Link href="/trabajos" className="fila-cliente">
              <span className="servicio-info">
                <strong>Mi portafolio</strong>
                <span className="meta">{trabajos ?? 0} {trabajos === 1 ? "trabajo subido" : "trabajos subidos"} · súbelos con el botón +</span>
              </span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
          <li>
            <Link href="/cuenta/perfil" className="fila-cliente">
              <span className="servicio-info">
                <strong>Mi perfil</strong>
                <span className="meta">Tu foto, especialidades y tu horario</span>
              </span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
          <li>
            <Link href="/clientes" className="fila-cliente">
              <span className="servicio-info">
                <strong>Clientes</strong>
                <span className="meta">Historial, notas y su tipo de cabello</span>
              </span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
          <li>
            <Link href="/mensajes" className="fila-cliente">
              <span className="servicio-info">
                <strong>Mensajes</strong>
                <span className="meta">Chat con los clientes de la barbería</span>
              </span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
          <li>
            <Link href="/empleos" className="fila-cliente">
              <span className="servicio-info">
                <strong>Vacantes</strong>
                <span className="meta">Barberías en Nura que buscan a alguien</span>
              </span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
          <li>
            <Link href={`/b/${slug}`} className="fila-cliente">
              <span className="servicio-info">
                <strong>Página de {nombre}</strong>
                <span className="meta">Servicios, precios y trabajos del equipo</span>
              </span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
        </ul>
        <p className="meta" style={{ margin: 0 }}>Precios, horarios y datos de la barbería los cambia tu encargado.</p>
        <form action={salir} style={{ alignSelf: "center" }}>
          <button type="submit" className="btn btn-texto" style={{ color: "var(--tinta-600)" }}>
            Cerrar sesión
          </button>
        </form>
      </div>
      <BarraBarberia activa="cuenta" />
    </main>
  );
}
