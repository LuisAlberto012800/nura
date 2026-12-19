import Link from "next/link";
import { Icono, type NombreIcono } from "./Iconos";
import { ChipSupervisor } from "./ChipSupervisor";
import { Logo } from "./Logo";

const PESTANAS: { clave: "inicio" | "tu"; texto: string; href: string; icono: NombreIcono }[] = [
  { clave: "inicio", texto: "Descubrir", href: "/inicio", icono: "descubrir" },
  { clave: "tu", texto: "Yo", href: "/tu", icono: "usuario" },
];

// Barra inferior de quien busca servicio: Descubrir y Yo. Las reservas viven
// dentro de Yo y en el menú de Descubrir.
// soloEscritorio: en pantallas de detalle o públicas (perfil de barbería,
// reservar, chat) la barra no aparece en celular, pero sí en computadora.
export function BarraClienta({ activa: pedida, soloEscritorio = false }: { activa: "inicio" | "citas" | "tu"; soloEscritorio?: boolean }) {
  const activa = pedida === "citas" ? "tu" : pedida;
  return (
    <>
    {!soloEscritorio && <ChipSupervisor vista="usuario" />}
    <nav className={`barra barra-dos${soloEscritorio ? " barra-escritorio" : ""}`} aria-label="Secciones">
      {/* En computadora la barra se vuelve columna lateral, con el logotipo arriba. */}
      <span className="barra-logo" aria-hidden="true">
        <Logo alto={24} />
      </span>
      {PESTANAS.map((p) => (
        <Link key={p.clave} href={p.href} className={activa === p.clave ? "activa" : undefined} aria-current={activa === p.clave ? "page" : undefined}>
          <Icono nombre={p.icono} />
          {p.texto}
        </Link>
      ))}
    </nav>
    </>
  );
}
