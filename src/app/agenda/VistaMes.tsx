import Link from "next/link";
import { diaLocal, diaSemana, horaLocal } from "@/lib/tiempo";
import type { CitaVista } from "./VistaSemana";

const ENCABEZADOS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

// Mes completo de lunes a domingo. En celular cada día dice cuántas citas
// tiene; en tableta y computadora enseña las primeras. Tocar un día abre su
// vista diaria.
export function VistaMes({
  dias,
  mes,
  hoy,
  diasQueTrabaja,
  citas,
  enlaceDia,
  quien,
}: {
  dias: string[];
  mes: string; // "2026-12"
  hoy: string;
  diasQueTrabaja: number[];
  citas: CitaVista[];
  enlaceDia: (dia: string) => string;
  // Con todo el equipo: con quién es cada cita (nombre corto).
  quien?: (c: CitaVista) => string | null;
}) {
  const porDia = new Map<string, CitaVista[]>();
  for (const c of citas) {
    const d = diaLocal(c.inicio);
    porDia.set(d, [...(porDia.get(d) ?? []), c]);
  }

  return (
    <div className="mes" role="region" aria-label="Agenda del mes">
      {ENCABEZADOS.map((e) => (
        <span key={e} className="mes-encabezado">
          {e}
        </span>
      ))}
      {dias.map((d) => {
        const lista = porDia.get(d) ?? [];
        const porConfirmar = lista.filter((c) => c.estado === "por_confirmar").length;
        const fuera = !d.startsWith(mes);
        const descansa = !diasQueTrabaja.includes(diaSemana(d));
        const clases = ["mes-dia", fuera && "fuera", descansa && "descansa", d === hoy && "hoy", d < hoy && "pasado"].filter(Boolean).join(" ");
        const total = lista.length;
        return (
          <Link
            key={d}
            href={enlaceDia(d)}
            className={clases}
            aria-label={`${Number(d.slice(8))}: ${total === 0 ? "sin citas" : total === 1 ? "1 cita" : `${total} citas`}`}
          >
            <strong className="mes-numero">{Number(d.slice(8))}</strong>
            {total > 0 && (
              <span className={`mes-cuenta${porConfirmar ? " pendiente" : ""}`}>{total}</span>
            )}
            {total > 0 && (
              <ul className="mes-citas">
                {lista.slice(0, 3).map((c) => (
                  <li key={c.id} className={c.estado}>
                    <b>{horaLocal(c.inicio)}</b> {quien ? quien(c) ?? c.servicio?.nombre ?? "Cita" : c.servicio?.nombre ?? "Cita"}
                  </li>
                ))}
                {total > 3 && <li className="mas">{total - 3} más</li>}
              </ul>
            )}
          </Link>
        );
      })}
    </div>
  );
}
