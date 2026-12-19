import Link from "next/link";
import { aMinutos, deMinutos, diaLocal, diaSemana, etiquetaDia, horaLocal } from "@/lib/tiempo";

const ALTO_HORA = 44; // px por cada hora

type Horario = { dia: number; inicio: string; fin: string };
export type CitaVista = {
  id: string;
  inicio: string;
  fin: string;
  estado: "por_confirmar" | "confirmada" | "completada" | "no_asistio";
  cliente: { nombre: string } | null;
  servicio: { nombre: string } | null;
};
export type BloqueoVista = { id: string; inicio: string; fin: string; motivo: string | null };

// Semana de lunes a domingo: una columna por día y una fila por hora.
// Tocar una hora libre abre Nueva cita; tocar el día abre su vista diaria.
export function VistaSemana({
  dias,
  hoy,
  horarios,
  citas,
  bloqueos,
  enlaceDia,
  enlaceNueva,
}: {
  dias: string[];
  hoy: string;
  horarios: Horario[];
  citas: CitaVista[];
  bloqueos: BloqueoVista[];
  enlaceDia: (dia: string) => string;
  enlaceNueva: (dia: string, hora: string) => string;
}) {
  const minutosDe = (instante: string) => aMinutos(horaLocal(instante));
  const finDe = (instante: string, inicio: string) => (diaLocal(instante) > diaLocal(inicio) ? 24 * 60 : minutosDe(instante));

  // Rango de horas: el horario más amplio de la semana, ampliado si hay citas fuera.
  let desde = 24 * 60;
  let hasta = 0;
  for (const d of dias) {
    const h = horarios.find((x) => x.dia === diaSemana(d));
    if (h) {
      desde = Math.min(desde, aMinutos(h.inicio));
      hasta = Math.max(hasta, aMinutos(h.fin));
    }
  }
  for (const c of [...citas, ...bloqueos]) {
    desde = Math.min(desde, minutosDe(c.inicio));
    hasta = Math.max(hasta, finDe(c.fin, c.inicio));
  }
  if (desde >= hasta) {
    desde = 9 * 60;
    hasta = 20 * 60;
  }
  desde = Math.max(0, Math.floor(desde / 60) * 60);
  hasta = Math.min(24 * 60, Math.ceil(hasta / 60) * 60);
  const horas: number[] = [];
  for (let m = desde; m < hasta; m += 60) horas.push(m);
  const y = (m: number) => ((m - desde) / 60) * ALTO_HORA;
  const alto = horas.length * ALTO_HORA;

  return (
    <div className="semana" role="region" aria-label="Agenda de la semana">
      <div className="semana-cabeza">
        <span aria-hidden="true" />
        {dias.map((d) => {
          const { corto, numero } = etiquetaDia(d);
          const descansa = !horarios.some((h) => h.dia === diaSemana(d));
          return (
            <Link key={d} href={enlaceDia(d)} className={`semana-dia${d === hoy ? " hoy" : ""}${descansa ? " descansa" : ""}`}>
              <span>{corto}</span>
              <strong>{numero}</strong>
            </Link>
          );
        })}
      </div>
      <div className="semana-cuerpo" style={{ height: alto }}>
        <div className="semana-horas" aria-hidden="true">
          {horas.map((m) => (
            <span key={m} style={{ top: y(m) }}>
              {deMinutos(m)}
            </span>
          ))}
        </div>
        {dias.map((d) => {
          const horario = horarios.find((h) => h.dia === diaSemana(d));
          const dentro = (m: number) => !!horario && m >= aMinutos(horario.inicio) && m < aMinutos(horario.fin);
          const pasado = d < hoy;
          const delDia = citas.filter((c) => diaLocal(c.inicio) === d);
          const bloqueosDia = bloqueos.filter((b) => diaLocal(b.inicio) <= d && diaLocal(b.fin) >= d);
          return (
            <div key={d} className={`semana-col${d === hoy ? " hoy" : ""}`}>
              {horas.map((m) =>
                dentro(m) && !pasado ? (
                  <Link
                    key={m}
                    href={enlaceNueva(d, deMinutos(m))}
                    className="semana-celda"
                    style={{ top: y(m), height: ALTO_HORA }}
                    aria-label={`Agendar el ${etiquetaDia(d).corto} ${etiquetaDia(d).numero} a las ${deMinutos(m)}`}
                  />
                ) : (
                  <div key={m} className={`semana-celda${dentro(m) ? "" : " fuera"}`} style={{ top: y(m), height: ALTO_HORA }} aria-hidden="true" />
                ),
              )}
              {bloqueosDia.map((b) => {
                const a = diaLocal(b.inicio) < d ? desde : Math.max(desde, minutosDe(b.inicio));
                const z = diaLocal(b.fin) > d ? hasta : Math.min(hasta, minutosDe(b.fin));
                if (z <= a) return null;
                return (
                  <div key={b.id} className="bloque-semana bloqueo" style={{ top: y(a) + 1, height: Math.max(y(z) - y(a) - 2, 18) }} title={b.motivo || "Bloqueado"}>
                    <span>{b.motivo || "Bloqueado"}</span>
                  </div>
                );
              })}
              {delDia.map((c) => {
                const a = minutosDe(c.inicio);
                const z = finDe(c.fin, c.inicio);
                return (
                  <Link
                    key={c.id}
                    href={`/agenda/cita/${c.id}`}
                    className={`bloque-semana cita ${c.estado}`}
                    style={{ top: y(a) + 1, height: Math.max(y(z) - y(a) - 2, 18) }}
                    title={`${horaLocal(c.inicio)} · ${c.servicio?.nombre ?? "Cita"} · ${c.cliente?.nombre ?? "Sin cliente"}`}
                  >
                    <strong>{horaLocal(c.inicio)}</strong>
                    <span>{c.servicio?.nombre ?? "Cita"}</span>
                    <span className="semana-cliente">{c.cliente?.nombre?.split(" ")[0] ?? ""}</span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
