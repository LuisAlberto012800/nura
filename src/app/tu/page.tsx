import Link from "next/link";
import { redirect } from "next/navigation";
import { BarraClienta } from "@/components/BarraClienta";
import { Icono } from "@/components/Iconos";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { sesionActual } from "@/lib/sesion";
import { salir } from "./acciones";
import { cabellosGuardados, textoCabello } from "@/lib/formato";
import { TarjetaInvitacion } from "@/components/TarjetaInvitacion";

export const metadata = { title: "Tú · Nura" };
export const dynamic = "force-dynamic";

const etiquetaCorta = (instante: string) =>
  new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(instante)).replace(",", " ·");

export default async function Tu() {
  if (!supabaseConfigurado) return <SinConfigurar />;
  // La sesión se revisa sin ir a Supabase (más rápido que pedir el usuario).
  const { supabase, user } = await sesionActual();
  if (!user) redirect("/");

  const cabellos = cabellosGuardados(user.user_metadata);
  const nombre = (user.user_metadata?.full_name || user.user_metadata?.name || user.email || "Tú") as string;
  // Su próxima reserva, para verla sin entrar (si falta la actualización 0008, no sale).
  // Invitaciones de barberías (si falta la actualización 0015, no salen).
  const [{ data: dCitas }, { data: dInvitaciones }] = await Promise.all([supabase.rpc("mis_citas"), supabase.rpc("mis_invitaciones")]);
  const invitaciones = (dInvitaciones ?? []) as { id: string; salon: string; colonia: string | null }[];
  const foto = user.user_metadata?.foto as string | undefined;
  const ahora = Date.now();
  const proximas = ((dCitas ?? []) as { inicio: string; fin: string; estado: string; salon: string }[])
    .filter((c) => Date.parse(c.fin) >= ahora && (c.estado === "por_confirmar" || c.estado === "confirmada"))
    .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio));
  const proxima = proximas[0];

  return (
    <main className="pantalla">
      <div className="contenido">
        <div className="fila" style={{ gap: 14 }}>
          {foto ? (
            <span className="avatar-foto avatar-foto-grande">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto} alt="" />
            </span>
          ) : (
            <span className="avatar avatar-grande">{nombre.charAt(0).toUpperCase()}</span>
          )}
          <div style={{ minWidth: 0 }}>
            <h1 className="titulo" style={{ fontSize: 22 }}>
              {nombre.includes("@") ? "Tu cuenta" : nombre.split(" ")[0]}
            </h1>
            <p className="meta" style={{ margin: 0, overflow: "hidden", textOverflow: "ellipsis" }}>
              Guadalajara
            </p>
          </div>
        </div>

        {invitaciones.map((i) => (
          <TarjetaInvitacion key={i.id} id={i.id} salon={i.salon} colonia={i.colonia} />
        ))}

        <ul className="filas-iconos">
          <li>
            <Link href="/tu/perfil">
              <Icono nombre="usuario" tamano={20} />
              <span>
                Mi perfil
                <small>{cabellos.length ? `Mi cabello: ${cabellos.map((c) => textoCabello(c)).join(", ").toLowerCase()}` : "Marca tu tipo de cabello"}</small>
              </span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
          <li>
            <Link href="/citas">
              <Icono nombre="agenda" tamano={20} />
              <span>
                Mis reservaciones
                <small>{proxima ? `Próxima: ${etiquetaCorta(proxima.inicio)} en ${proxima.salon}` : "Aún no tienes reservas próximas"}</small>
              </span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
          <li>
            <Link href="/citas#pasadas">
              <Icono nombre="historial" tamano={20} />
              <span>Mi historial</span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
          <li>
            <Link href="/tu/guardados">
              <Icono nombre="estrella" tamano={20} />
              <span>Mis favoritos</span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
          <li>
            <Link href="/tu/seguidos">
              <Icono nombre="seguidos" tamano={20} />
              <span>Mis seguidos</span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
          <li>
            <Link href="/tu/tarjetas">
              <Icono nombre="regalo" tamano={20} />
              <span>Mis tarjetas de lealtad</span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
          <li>
            <Link href="/chats">
              <Icono nombre="mensaje" tamano={20} />
              <span>Mis mensajes</span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
          <li>
            <Link href="/unirme">
              <Icono nombre="clientes" tamano={20} />
              <span>
                Trabajo en una barbería
                <small>Únete a su equipo en Nura</small>
              </span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
          <li>
            <Link href="/alta" className="accion">
              <Icono nombre="camara" tamano={20} />
              <span>Soy estilista: abrir cuenta profesional</span>
              <Icono nombre="siguiente" tamano={16} />
            </Link>
          </li>
          <li>
            <form action={salir}>
              <button type="submit" className="fila-salir">
                <Icono nombre="salir" tamano={20} />
                <span>Salir</span>
              </button>
            </form>
          </li>
        </ul>
      </div>
      <BarraClienta activa="tu" />
    </main>
  );
}
