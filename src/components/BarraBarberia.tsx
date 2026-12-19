import Link from "next/link";
import { contextoBarberia } from "@/lib/sesion";
import { Icono } from "./Iconos";
import { ChipSupervisor } from "./ChipSupervisor";
import { Logo } from "./Logo";

type Pestana = "hoy" | "agenda" | "subir" | "portafolio" | "clientes" | "cuenta";

// Barra inferior de la barbería, igual para encargado y barbero: Hoy, subir
// trabajo (+) y Cuenta.
// - Hoy: el barbero ve sus citas y su agenda en una sola pantalla; el
//   encargado ve el día de toda la barbería, con acceso a la agenda.
// - Cuenta: portafolio, perfil y, para el encargado, todo lo del negocio.
// soloEscritorio: en pantallas de detalle (nueva cita, ficha de cliente…)
// la barra no aparece en celular, pero en computadora sí queda la columna
// lateral para no perder el camino.
export async function BarraBarberia({ activa, soloEscritorio = false }: { activa: Pestana; soloEscritorio?: boolean }) {
  const { salon } = await contextoBarberia();
  const esEncargado = salon.rol === "dueno";
  const enHoy = activa === "hoy" || activa === "agenda";
  const enCuenta = activa === "cuenta" || activa === "clientes" || activa === "portafolio";
  return (
    <>
      {!soloEscritorio && <ChipSupervisor vista={esEncargado ? "encargado" : "barbero"} />}
      <nav className={`barra barra-tres${soloEscritorio ? " barra-escritorio" : ""}`} aria-label="Secciones">
        {/* En computadora la barra se vuelve columna lateral, con el logotipo arriba. */}
        <span className="barra-logo" aria-hidden="true">
          <Logo alto={24} />
        </span>
        <Link href={esEncargado ? "/hoy" : "/agenda"} className={enHoy ? "activa" : undefined} aria-current={enHoy ? "page" : undefined}>
          <Icono nombre="hoy" />
          Hoy
        </Link>
        <Link href="/subir" className="barra-boton-subir" aria-label="Subir trabajo" aria-current={activa === "subir" ? "page" : undefined}>
          <span className="central">
            <Icono nombre="mas" tamano={26} grosor={2.4} />
          </span>
          <span className="barra-subir">Subir trabajo</span>
        </Link>
        <Link href="/cuenta" className={enCuenta ? "activa" : undefined} aria-current={enCuenta ? "page" : undefined}>
          <Icono nombre="cuenta" />
          Cuenta
        </Link>
      </nav>
    </>
  );
}
