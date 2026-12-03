import Link from "next/link";
import { Icono, type NombreIcono } from "./Iconos";
import { ChipSupervisor } from "./ChipSupervisor";

const PESTANAS: { clave: "inicio" | "tu"; texto: string; href: string; icono: NombreIcono }[] = [
  { clave: "inicio", texto: "Descubrir", href: "/inicio", icono: "descubrir" },
  { clave: "tu", texto: "Yo", href: "/tu", icono: "usuario" },
];

// Barra inferior de quien busca servicio: Descubrir y Yo. Las reservas viven
// dentro de Yo y en el menú de Descubrir.
export function BarraClienta({ activa: pedida }: { activa: "inicio" | "citas" | "tu" }) {
  const activa = pedida === "citas" ? "tu" : pedida;
  return (
    <>
    <ChipSupervisor vista="usuario" />
    <nav className="barra barra-dos" aria-label="Secciones">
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
