import Link from "next/link";
import { contextoBarberia } from "@/lib/sesion";
import { Icono, type NombreIcono } from "./Iconos";
import { ChipSupervisor } from "./ChipSupervisor";
import { Logo } from "./Logo";

type Pestana =
  | "hoy"
  | "agenda"
  | "subir"
  | "datos"
  | "equipo"
  | "perfil"
  | "portafolio"
  | "clientes"
  | "servicios"
  | "promociones"
  | "cuenta";

// Menú de la columna lateral en computadora, en este orden. Las secciones
// del negocio solo las ve el encargado.
const MENU: { clave: Pestana; texto: string; href: string; icono: NombreIcono; soloEncargado?: boolean }[] = [
  { clave: "hoy", texto: "Hoy", href: "/hoy", icono: "hoy" },
  { clave: "datos", texto: "Datos de tu barbería", href: "/cuenta/datos", icono: "cuenta", soloEncargado: true },
  { clave: "equipo", texto: "Equipo", href: "/equipo", icono: "clientes", soloEncargado: true },
  { clave: "perfil", texto: "Mi perfil", href: "/cuenta/perfil", icono: "usuario" },
  { clave: "portafolio", texto: "Portafolio", href: "/trabajos", icono: "foto" },
  { clave: "clientes", texto: "Clientes", href: "/clientes", icono: "seguidos" },
  { clave: "servicios", texto: "Servicios y precios", href: "/servicios", icono: "tijeras", soloEncargado: true },
  { clave: "promociones", texto: "Cupones y tarjeta de lealtad", href: "/cupones", icono: "regalo", soloEncargado: true },
];

// Barra de la barbería, igual para encargado y barbero.
// - Celular y tableta: abajo, con Hoy, subir trabajo (+) y Cuenta.
// - Computadora: columna lateral con el menú completo (MENU), Más opciones
//   (el resto de Cuenta) y Subir trabajo.
// soloEscritorio: en pantallas de detalle (nueva cita, ficha de cliente…)
// la barra no aparece en celular, pero en computadora sí queda la columna
// lateral para no perder el camino.
export async function BarraBarberia({ activa, soloEscritorio = false }: { activa: Pestana; soloEscritorio?: boolean }) {
  const { salon } = await contextoBarberia();
  const esEncargado = salon.rol === "dueno";
  const hrefHoy = esEncargado ? "/hoy" : "/agenda";
  const enHoy = activa === "hoy" || activa === "agenda";
  const enCuenta = !enHoy && activa !== "subir";
  return (
    <>
      {!soloEscritorio && <ChipSupervisor vista={esEncargado ? "encargado" : "barbero"} />}
      <nav className={`barra barra-tres${soloEscritorio ? " barra-escritorio" : ""}`} aria-label="Secciones">
        {/* En computadora la barra se vuelve columna lateral, con el logotipo arriba. */}
        <span className="barra-logo" aria-hidden="true">
          <Logo alto={24} />
        </span>

        {/* Celular y tableta */}
        <Link href={hrefHoy} aria-current={enHoy ? "page" : undefined} className={`solo-movil${enHoy ? " activa" : ""}`}>
          <Icono nombre="hoy" />
          Hoy
        </Link>

        {/* Computadora */}
        {MENU.filter((m) => esEncargado || !m.soloEncargado).map((m) => {
          const si = m.clave === "hoy" ? enHoy : activa === m.clave;
          return (
            <Link key={m.clave} href={m.clave === "hoy" ? hrefHoy : m.href} aria-current={si ? "page" : undefined} className={`solo-escritorio${si ? " activa" : ""}`}>
              <Icono nombre={m.icono} />
              {m.texto}
            </Link>
          );
        })}
        <Link href="/cuenta" aria-current={activa === "cuenta" ? "page" : undefined} className={`solo-escritorio barra-mas${activa === "cuenta" ? " activa" : ""}`}>
          <Icono nombre="menu" />
          Más opciones
        </Link>

        <Link href="/subir" className="barra-boton-subir" aria-label="Subir trabajo" aria-current={activa === "subir" ? "page" : undefined}>
          <span className="central">
            <Icono nombre="mas" tamano={26} grosor={2.4} />
          </span>
          <span className="barra-subir">Subir trabajo</span>
        </Link>

        {/* Celular y tableta */}
        <Link href="/cuenta" aria-current={enCuenta ? "page" : undefined} className={`solo-movil${enCuenta ? " activa" : ""}`}>
          <Icono nombre="cuenta" />
          Cuenta
        </Link>
      </nav>
    </>
  );
}
