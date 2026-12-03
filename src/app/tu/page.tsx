import Link from "next/link";
import { redirect } from "next/navigation";
import { BarraClienta } from "@/components/BarraClienta";
import { Icono } from "@/components/Iconos";
import { MenuCliente } from "@/components/MenuCliente";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { crearClienteServidor } from "@/lib/supabase/server";
import { salir } from "./acciones";
import { cabellosGuardados, textoCabello } from "@/lib/formato";

export const metadata = { title: "Tú · Nura" };
export const dynamic = "force-dynamic";

export default async function Tu() {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const cabellos = cabellosGuardados(user.user_metadata);
  const nombre = (user.user_metadata?.full_name || user.user_metadata?.name || user.email || "Tú") as string;

  return (
    <main className="pantalla">
      <div className="contenido">
        <div className="fila" style={{ gap: 14 }}>
          <span style={{ order: 2, marginLeft: "auto" }}>
            <MenuCliente nombre={nombre.includes("@") ? "Tu cuenta" : nombre.split(" ")[0]} />
          </span>
          <span className="avatar avatar-grande">{nombre.charAt(0).toUpperCase()}</span>
          <div style={{ minWidth: 0 }}>
            <h1 className="titulo" style={{ fontSize: 22 }}>
              {nombre.includes("@") ? "Tu cuenta" : nombre.split(" ")[0]}
            </h1>
            <p className="meta" style={{ margin: 0, overflow: "hidden", textOverflow: "ellipsis" }}>
              Guadalajara
            </p>
          </div>
        </div>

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
        </ul>

        <form action={salir}>
          <button type="submit" className="btn btn-texto" style={{ color: "var(--tinta-600)" }}>
            Cerrar sesión
          </button>
        </form>
      </div>
      <BarraClienta activa="tu" />
    </main>
  );
}
