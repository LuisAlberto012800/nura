import type { Beneficio } from "@/lib/lealtad";
import { Icono } from "./Iconos";

// La tarjeta dibujada: un círculo por espacio; los llenos son asistencias,
// y el regalo marca dónde hay beneficio.
export function TarjetaSellos({ espacios, sellos = 0, beneficios, chica = false }: { espacios: number; sellos?: number; beneficios: Beneficio[]; chica?: boolean }) {
  const conBeneficio = new Set(beneficios.map((b) => b.en_sello));
  const columnas = espacios <= 6 ? espacios : espacios <= 12 ? Math.ceil(espacios / 2) : Math.min(10, Math.ceil(espacios / 3));
  return (
    <ol className={`sellos${chica ? " chica" : ""}`} style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }} aria-label={`${sellos} de ${espacios} sellos`}>
      {Array.from({ length: espacios }, (_, i) => {
        const n = i + 1;
        const lleno = n <= sellos;
        const premio = conBeneficio.has(n);
        return (
          <li key={n} className={`sello${lleno ? " lleno" : ""}${premio ? " premio" : ""}`}>
            {lleno ? <Icono nombre="check" tamano={chica ? 14 : 18} grosor={3} /> : premio ? <Icono nombre="regalo" tamano={chica ? 14 : 18} /> : <span>{n}</span>}
          </li>
        );
      })}
    </ol>
  );
}
