import Link from "next/link";
import { aMinutos, deMinutos, diaLocal, diaSemana, etiquetaDia, horaLocal } from "@/lib/tiempo";
import type { BloqueoVista, CitaVista } from "./VistaSemana";

// Agenda de todo el equipo (solo el encargado, opción "Todos").
// - Día: una columna por barbero, con su horario, citas y bloqueos.
// - Semana: una fila por barbero y una columna por día. En los días que
//   trabaja, el espacio libre del cuadro agenda otra cita, tenga o no citas.
// En celular se desliza de lado si no caben todos.

type Horario = { dia: number; inicio: string; fin: string };
export type BarberoVista = { id: string; nombre: string; corto: string; foto_url: string | null; horarios: Horario[] };
export type CitaEquipo = CitaVista & { estilista_id: string };
export type BloqueoEquipo = BloqueoVista & { estilista_id: string };

const ALTO_MEDIA_HORA = 32;

function Cara({ b }: { b: BarberoVista }) {
  return b.foto_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={b.foto_url} alt="" className="equipo-cara" />
  ) : (
    <span className="equipo-cara equipo-inicial" aria-hidden="true">
      {b.nombre.charAt(0).toUpperCase()}
    </span>
  );
}

export function EquipoDia({
  dia,
  hoy,
  equipo,
  citas,
  bloqueos,
  enlaceNueva,
}: {
  dia: string;
  hoy: string;
  equipo: BarberoVista[];
  citas: CitaEquipo[];
  bloqueos: BloqueoEquipo[];
  enlaceNueva: (estilista: string, hora: string) => string;
}) {
  const minutosDe = (instante: string) => aMinutos(horaLocal(instante));
  const finDe = (instante: string, inicio: string) => (diaLocal(instante) > diaLocal(inicio) ? 24 * 60 : minutosDe(instante));
  const horarioDe = (b: BarberoVista) => b.horarios.find((h) => h.dia === diaSemana(dia));

  // Rango: el horario más amplio del equipo ese día, ampliado si hay citas fuera.
  let desde = 24 * 60;
  let hasta = 0;
  for (const b of equipo) {
    const h = horarioDe(b);
    if (h) {
      desde = Math.min(desde, aMinutos(h.inicio));
      hasta = Math.max(hasta, aMinutos(h.fin));
    }
  }
  for (const c of [...citas, ...bloqueos]) {
    if (diaLocal(c.inicio) !== dia) continue;
    desde = Math.min(desde, minutosDe(c.inicio));
    hasta = Math.max(hasta, finDe(c.fin, c.inicio));
  }
  if (desde >= hasta) {
    desde = 9 * 60;
    hasta = 20 * 60;
  }
  desde = Math.max(0, Math.floor(desde / 60) * 60);
  hasta = Math.min(24 * 60, Math.ceil(hasta / 30) * 30);
  const franjas: number[] = [];
  for (let m = desde; m < hasta; m += 30) franjas.push(m);
  const y = (m: number) => ((m - desde) / 30) * ALTO_MEDIA_HORA;
  const alto = franjas.length * ALTO_MEDIA_HORA;
  const pasado = dia < hoy;
  const columnas = `44px repeat(${equipo.length}, minmax(132px, 1fr))`;

  return (
    <div className="equipo-agenda" role="region" aria-label="Agenda del día de todo el equipo">
      <div className="equipo-tabla" style={{ minWidth: 44 + equipo.length * 132 }}>
        <div className="equipo-cabeza" style={{ gridTemplateColumns: columnas }}>
          <span aria-hidden="true" />
          {equipo.map((b) => {
            const h = horarioDe(b);
            return (
              <div key={b.id} className={`equipo-quien${h ? "" : " descansa"}`}>
                <Cara b={b} />
                <span>
                  <strong>{b.corto}</strong>
                  <small>{h ? `${h.inicio.slice(0, 5)}–${h.fin.slice(0, 5)}` : "Descansa"}</small>
                </span>
              </div>
            );
          })}
        </div>
        <div className="equipo-cuerpo" style={{ gridTemplateColumns: columnas, height: alto }}>
          <div className="semana-horas" aria-hidden="true">
            {franjas
              .filter((m) => m % 60 === 0)
              .map((m) => (
                <span key={m} style={{ top: y(m) }}>
                  {deMinutos(m)}
                </span>
              ))}
          </div>
          {equipo.map((b) => {
            const h = horarioDe(b);
            const dentro = (m: number) => !!h && m >= aMinutos(h.inicio) && m < aMinutos(h.fin);
            const suyas = citas.filter((c) => c.estilista_id === b.id && diaLocal(c.inicio) === dia);
            const suyosBloqueos = bloqueos.filter((x) => x.estilista_id === b.id && diaLocal(x.inicio) <= dia && diaLocal(x.fin) >= dia);
            return (
              <div key={b.id} className="semana-col">
                {franjas.map((m) =>
                  dentro(m) && !pasado ? (
                    <Link
                      key={m}
                      href={enlaceNueva(b.id, deMinutos(m))}
                      className={`semana-celda${m % 60 === 0 ? "" : " media"}`}
                      style={{ top: y(m), height: ALTO_MEDIA_HORA }}
                      aria-label={`Agendar con ${b.corto} a las ${deMinutos(m)}`}
                    />
                  ) : (
                    <div
                      key={m}
                      className={`semana-celda${m % 60 === 0 ? "" : " media"}${dentro(m) ? "" : " fuera"}`}
                      style={{ top: y(m), height: ALTO_MEDIA_HORA }}
                      aria-hidden="true"
                    />
                  ),
                )}
                {suyosBloqueos.map((x) => {
                  const a = diaLocal(x.inicio) < dia ? desde : Math.max(desde, minutosDe(x.inicio));
                  const z = diaLocal(x.fin) > dia ? hasta : Math.min(hasta, minutosDe(x.fin));
                  if (z <= a) return null;
                  return (
                    <div key={x.id} className="bloque-semana bloqueo" style={{ top: y(a) + 1, height: Math.max(y(z) - y(a) - 2, 20) }} title={x.motivo || "Bloqueado"}>
                      <span>{x.motivo || "Bloqueado"}</span>
                    </div>
                  );
                })}
                {suyas.map((c) => {
                  const a = minutosDe(c.inicio);
                  const z = finDe(c.fin, c.inicio);
                  return (
                    <Link
                      key={c.id}
                      href={`/agenda/cita/${c.id}`}
                      className={`bloque-semana bloque-equipo cita ${c.estado}`}
                      style={{ top: y(a) + 1, height: Math.max(y(z) - y(a) - 2, 22) }}
                      title={`${horaLocal(c.inicio)} · ${c.servicio?.nombre ?? "Cita"} · ${c.cliente?.nombre ?? "Sin cliente"} · con ${b.corto}`}
                    >
                      <strong>
                        {horaLocal(c.inicio)} · {c.servicio?.nombre ?? "Cita"}
                      </strong>
                      <span>
                        {c.cliente?.nombre ?? "Sin cliente"}
                        {c.estado === "por_confirmar" ? " · por confirmar" : ""}
                      </span>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function EquipoSemana({
  dias,
  hoy,
  equipo,
  citas,
  enlaceDia,
  enlaceNueva,
}: {
  dias: string[];
  hoy: string;
  equipo: BarberoVista[];
  citas: CitaEquipo[];
  enlaceDia: (dia: string) => string;
  enlaceNueva: (estilista: string, dia: string) => string;
}) {
  const columnas = `118px repeat(${dias.length}, minmax(96px, 1fr))`;
  return (
    <div className="equipo-agenda" role="region" aria-label="Agenda de la semana de todo el equipo">
      <div className="equipo-tabla" style={{ minWidth: 118 + dias.length * 96 }}>
        <div className="equipo-semana-fila equipo-semana-cabeza" style={{ gridTemplateColumns: columnas }}>
          <span aria-hidden="true" />
          {dias.map((d) => {
            const { corto, numero } = etiquetaDia(d);
            return (
              <Link key={d} href={enlaceDia(d)} className={`semana-dia${d === hoy ? " hoy" : ""}`}>
                <span>{corto}</span>
                <strong>{numero}</strong>
              </Link>
            );
          })}
        </div>
        {equipo.map((b) => (
          <div key={b.id} className="equipo-semana-fila" style={{ gridTemplateColumns: columnas }}>
            <div className="equipo-quien">
              <Cara b={b} />
              <span>
                <strong>{b.corto}</strong>
              </span>
            </div>
            {dias.map((d) => {
              const trabaja = b.horarios.some((h) => h.dia === diaSemana(d));
              const suyas = citas.filter((c) => c.estilista_id === b.id && diaLocal(c.inicio) === d);
              return (
                <div key={d} className={`equipo-celda${trabaja ? "" : " descansa"}${d === hoy ? " hoy" : ""}`}>
                  {suyas.slice(0, 4).map((c) => (
                    <Link key={c.id} href={`/agenda/cita/${c.id}`} className={`equipo-mini cita ${c.estado}`} title={`${horaLocal(c.inicio)} · ${c.servicio?.nombre ?? "Cita"} · ${c.cliente?.nombre ?? "Sin cliente"}`}>
                      <b>{horaLocal(c.inicio)}</b> {c.servicio?.nombre ?? "Cita"}
                    </Link>
                  ))}
                  {suyas.length > 4 && (
                    <Link href={enlaceDia(d)} className="equipo-mas">
                      {suyas.length - 4} más
                    </Link>
                  )}
                  {/* Aunque ya tenga citas, el espacio que queda sirve para agendar otra. */}
                  {trabaja && d >= hoy && (
                    <Link
                      href={enlaceNueva(b.id, d)}
                      className={`equipo-agregar${suyas.length ? " con-citas" : ""}`}
                      aria-label={`Agendar otra cita con ${b.corto} el ${etiquetaDia(d).corto} ${etiquetaDia(d).numero}`}
                    >
                      {suyas.length ? "+ Agendar" : "+"}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
