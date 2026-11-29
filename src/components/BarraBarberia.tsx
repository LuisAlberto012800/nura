import Link from "next/link";
import { contextoBarberia } from "@/lib/sesion";
import { Icono, type NombreIcono } from "./Iconos";
import { MenuEncargado } from "./MenuEncargado";
import { ChipSupervisor } from "./ChipSupervisor";

type Pestana = "hoy" | "agenda" | "subir" | "portafolio" | "clientes" | "cuenta";

const LADO_A: { clave: Pestana; texto: string; href: string; icono: NombreIcono }[] = [
  { clave: "hoy", texto: "Hoy", href: "/hoy", icono: "hoy" },
  { clave: "agenda", texto: "Agenda", href: "/agenda", icono: "agenda" },
];
const PORTAFOLIO: (typeof LADO_A)[number] = { clave: "portafolio", texto: "Portafolio", href: "/trabajos", icono: "descubrir" };
const CUENTA: (typeof LADO_A)[number] = { clave: "cuenta", texto: "Cuenta", href: "/cuenta", icono: "cuenta" };

// Barra inferior de la barbería: Hoy, Agenda, subir trabajo, Portafolio y
// "Menú" (encargado) o "Cuenta" (barbero). Clientes vive dentro de Menú/Cuenta.
export async function BarraBarberia({ activa }: { activa: Pestana }) {
  const { salon } = await contextoBarberia();
  const enlace = (p: (typeof LADO_A)[number]) => (
    <Link key={p.clave} href={p.href} className={activa === p.clave ? "activa" : undefined} aria-current={activa === p.clave ? "page" : undefined}>
      <Icono nombre={p.icono} />
      {p.texto}
    </Link>
  );
  return (
    <>
    <ChipSupervisor vista={salon.rol === "dueno" ? "encargado" : "barbero"} />
    <nav className="barra" aria-label="Secciones">
      {LADO_A.map(enlace)}
      <Link href="/subir" aria-label="Subir trabajo" aria-current={activa === "subir" ? "page" : undefined}>
        <span className="central">
          <Icono nombre="mas" tamano={26} grosor={2.4} />
        </span>
      </Link>
      {enlace(PORTAFOLIO)}
      {salon.rol === "dueno" ? (
        <MenuEncargado nombre={salon.nombre} slug={salon.slug} activa={activa === "cuenta" || activa === "clientes"} />
      ) : (
        enlace({ ...CUENTA, clave: activa === "clientes" ? "clientes" : "cuenta" })
      )}
    </nav>
    </>
  );
}
