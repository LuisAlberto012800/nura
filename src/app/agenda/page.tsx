import Link from "next/link";
import { BarraBarberia } from "@/components/BarraBarberia";
import { Icono } from "@/components/Iconos";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { contextoBarberia } from "@/lib/sesion";
import {
  aInstante,
  aMinutos,
  deMinutos,
  diaSemana,
  esDiaValido,
  etiquetaDia,
  fechaLarga,
  horaLocal,
  hoyLocal,
  sumarDias,
} from "@/lib/tiempo";
import { cambiarEstado, quitarBloqueo } from "./acciones";
import { duracionTexto } from "@/lib/formato";
import { BloqueCita } from "./BloqueCita";
import { VistaSemana } from "./VistaSemana";
import { EquipoDia, EquipoSemana, type BarberoVista, type CitaEquipo, type BloqueoEquipo } from "./VistaEquipo";
import { nombresCortos } from "@/lib/formato";
import { VistaMes } from "./VistaMes";
import { ActualizarEnVivo } from "@/components/ActualizarEnVivo";

export const metadata = { title: "Agenda · Nura" };
export const dynamic = "force-dynamic";

const ALTO_MEDIA_HORA = 48; // px por cada 30 minutos

type Vista = "dia" | "semana" | "mes";
const VISTAS: { clave: Vista; texto: string }[] = [
  { clave: "dia", texto: "Día" },
  { clave: "semana", texto: "Semana" },
  { clave: "mes", texto: "Mes" },
];
const esVista = (v: string | undefined): v is Vista => v === "dia" || v === "semana" || v === "mes";

// Lunes de la semana del día dado.
const lunesDe = (dia: string) => sumarDias(dia, -((diaSemana(dia) + 6) % 7));
// "2026-12-15" -> "2026-11-01" o "2027-01-01" según n.
function mesMas(dia: string, n: number): string {
  const d = new Date(`${dia.slice(0, 7)}-01T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const nombreMes = (dia: string) => MESES[Number(dia.slice(5, 7)) - 1];
// "15 al 21 de diciembre" o "29 de diciembre al 4 de enero"
function textoSemana(lunes: string): string {
  const domingo = sumarDias(lunes, 6);
  const a = Number(lunes.slice(8));
  const z = Number(domingo.slice(8));
  if (lunes.slice(0, 7) === domingo.slice(0, 7)) return `Del ${a} al ${z} de ${nombreMes(lunes)}`;
  return `Del ${a} de ${nombreMes(lunes)} al ${z} de ${nombreMes(domingo)}`;
}

type Estilista = { id: string; nombre: string; usuario_id: string | null; foto_url?: string | null; horarios: { dia: number; inicio: string; fin: string }[] };
type Cita = {
  id: string;
  inicio: string;
  fin: string;
  estado: "por_confirmar" | "confirmada" | "completada" | "no_asistio";
  cliente: { nombre: string } | null;
  servicio: { nombre: string } | null;
};
type Bloqueo = { id: string; inicio: string; fin: string; motivo: string | null };

const ESTADO_TEXTO: Record<Cita["estado"], string> = {
  por_confirmar: "por confirmar",
  confirmada: "",
  completada: "completada",
  no_asistio: "no asistió",
};

export default async function Agenda({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const sp = await searchParams;
  const { supabase, user, salon } = await contextoBarberia();

  const hoy = hoyLocal();
  const dia = esDiaValido(sp.dia) ? sp.dia : hoy;
  const vista: Vista = esVista(sp.vista) ? sp.vista : "dia";

  const { data: datosEquipo } = await supabase
    .from("estilistas")
    .select("id, nombre, usuario_id, foto_url, horarios(dia, inicio, fin)")
    .eq("salon_id", salon.id)
    .eq("activo", true)
    .order("creado_en");
  const equipo = (datosEquipo ?? []) as Estilista[];
  // El barbero solo ve su propia agenda; el encargado puede ver la de cada quien.
  const esBarbero = salon.rol !== "dueno";
  const mio = equipo.find((e) => e.usuario_id === user.id);

  if (esBarbero && !mio) {
    return (
      <main className="pantalla">
        <div className="contenido">
          <h1 className="titulo">Hoy</h1>
          <p className="aviso aviso-neutro">Tu encargado todavía no liga tu cuenta a tu perfil del equipo. Cuando lo haga, aquí verás tus citas y tu agenda.</p>
        </div>
        <BarraBarberia activa="hoy" />
      </main>
    );
  }

  if (equipo.length === 0) {
    return (
      <main className="pantalla">
        <div className="contenido">
          <h1 className="titulo">Agenda</h1>
          <p className="aviso aviso-neutro">Primero agrega a alguien del equipo con su horario.</p>
          <Link className="btn" href="/equipo">
            Ir a Equipo y horarios
          </Link>
        </div>
        <BarraBarberia activa={esBarbero ? "hoy" : "agenda"} />
      </main>
    );
  }

  const estilista = esBarbero ? mio! : (equipo.find((e) => e.id === sp.e) ?? mio ?? equipo[0]);
  // Encargado: "Todos" junta la agenda de todo el equipo. Es lo que abre si
  // no eligió a alguien en particular.
  const verTodos = !esBarbero && equipo.length > 1 && (sp.e === "todos" || !equipo.some((e) => e.id === sp.e));
  const cortos = nombresCortos(equipo);
  const barberos: BarberoVista[] = equipo.map((e) => ({ id: e.id, nombre: e.nombre, corto: cortos.get(e.id) ?? e.nombre, foto_url: e.foto_url ?? null, horarios: e.horarios }));
  const claveE = verTodos ? "todos" : estilista.id;
  // Días que abarca la vista: uno, la semana de lunes a domingo o el mes
  // completo (con los días de otros meses que llenan la primera y última fila).
  const primeroMes = `${dia.slice(0, 7)}-01`;
  const ultimoMes = sumarDias(mesMas(dia, 1), -1);
  const diasVista =
    vista === "dia"
      ? [dia]
      : vista === "semana"
      ? Array.from({ length: 7 }, (_, i) => sumarDias(lunesDe(dia), i))
      : (() => {
          const lista: string[] = [];
          for (let d = lunesDe(primeroMes); d <= sumarDias(lunesDe(ultimoMes), 6); d = sumarDias(d, 1)) lista.push(d);
          return lista;
        })();
  const desde = aInstante(diasVista[0], "00:00");
  const hasta = aInstante(sumarDias(diasVista[diasVista.length - 1], 1), "00:00");

  const [{ data: datosCitas }, { data: datosBloqueos }] = await Promise.all([
    (() => {
      const q = supabase
        .from("citas")
        .select("id, inicio, fin, estado, estilista_id, cliente:clientes(nombre), servicio:servicios(nombre)")
        .eq("salon_id", salon.id)
        .neq("estado", "cancelada")
        .gte("inicio", desde)
        .lt("inicio", hasta)
        .order("inicio");
      return verTodos ? q : q.eq("estilista_id", estilista.id);
    })(),
    (() => {
      const q = supabase
        .from("bloqueos")
        .select("id, inicio, fin, motivo, estilista_id")
        .eq("salon_id", salon.id)
        .lt("inicio", hasta)
        .gt("fin", desde)
        .order("inicio");
      return verTodos ? q : q.eq("estilista_id", estilista.id);
    })(),
  ]);
  const citas = (datosCitas ?? []) as unknown as Cita[];
  const bloqueos = (datosBloqueos ?? []) as Bloqueo[];

  // Rango visible: el horario del día, ampliado si hay citas fuera de él.
  const horario = estilista.horarios.find((h) => h.dia === diaSemana(dia));
  const minutosDe = (instante: string) => aMinutos(horaLocal(instante));
  let inicioVista = horario ? aMinutos(horario.inicio) : 9 * 60;
  let finVista = horario ? aMinutos(horario.fin) : 20 * 60;
  for (const c of [...citas, ...bloqueos]) {
    inicioVista = Math.min(inicioVista, minutosDe(c.inicio));
    finVista = Math.max(finVista, Math.min(24 * 60, minutosDe(c.fin) || 24 * 60));
  }
  inicioVista = Math.floor(inicioVista / 60) * 60;
  finVista = Math.ceil(finVista / 30) * 30;
  const franjas: number[] = [];
  for (let m = inicioVista; m < finVista; m += 30) franjas.push(m);
  const dentroDeHorario = (m: number) => !!horario && m >= aMinutos(horario.inicio) && m < aMinutos(horario.fin);
  const y = (m: number) => ((m - inicioVista) / 30) * ALTO_MEDIA_HORA;

  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(hoy, i));
  // Puntito bajo los días que ya tienen citas.
  const consultaSemana = supabase
    .from("citas")
    .select("inicio")
    .eq("salon_id", salon.id)
    .in("estado", ["por_confirmar", "confirmada"])
    .gte("inicio", aInstante(hoy, "00:00"))
    .lt("inicio", aInstante(sumarDias(hoy, 7), "00:00"));
  const { data: dSemana } = await (verTodos ? consultaSemana : consultaSemana.eq("estilista_id", estilista.id));
  const conCitas = new Set(((dSemana ?? []) as { inicio: string }[]).map((c) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date(c.inicio))));

  // Cuánto tiempo libre le queda ese día dentro de su horario.
  let libres = 0;
  if (horario) {
    for (let m = aMinutos(horario.inicio); m < aMinutos(horario.fin); m += 30) {
      const ocupado = [...citas, ...bloqueos].some((c) => minutosDe(c.inicio) < m + 30 && (minutosDe(c.fin) || 24 * 60) > m);
      if (!ocupado) libres += 30;
    }
  }
  const textoLibre = libres === 0 ? "sin horas libres" : `${duracionTexto(libres)} libres`;
  // Los días pasados se pueden consultar, pero no agendar.
  const pasado = dia < hoy;
  const diaParaAgendar = pasado ? hoy : dia;
  const consulta = (d: string, v: Vista = vista) => `/agenda?vista=${v}&dia=${d}&e=${claveE}`;
  const paso = (n: number) => (vista === "dia" ? sumarDias(dia, n) : vista === "semana" ? sumarDias(dia, 7 * n) : mesMas(dia, n));
  const nombrePaso = vista === "dia" ? "Día" : vista === "semana" ? "Semana" : "Mes";
  const titulo =
    vista === "dia"
      ? fechaLarga(dia)
      : vista === "semana"
      ? textoSemana(lunesDe(dia))
      : `${nombreMes(dia).charAt(0).toUpperCase()}${nombreMes(dia).slice(1)} ${dia.slice(0, 4)}`;
  const enEsteRango = diasVista.includes(hoy);
  const citaCancelada = sp.cancelada;

  // Barbero: arriba del calendario, sus citas de hoy y las reservas por confirmar.
  const [{ data: dHoy }, { data: dPorConfirmar }, { data: dYo }] = esBarbero
    ? await Promise.all([
        supabase
          .from("citas")
          .select("id, inicio, fin, estado, cliente:clientes(nombre), servicio:servicios(nombre)")
          .eq("salon_id", salon.id)
          .eq("estilista_id", estilista.id)
          .in("estado", ["por_confirmar", "confirmada", "completada"])
          .gte("inicio", aInstante(hoy, "00:00"))
          .lt("inicio", aInstante(sumarDias(hoy, 1), "00:00"))
          .order("inicio"),
        supabase
          .from("citas")
          .select("id, inicio, fin, estado, cliente:clientes(nombre), servicio:servicios(nombre)")
          .eq("salon_id", salon.id)
          .eq("estilista_id", estilista.id)
          .eq("estado", "por_confirmar")
          .gte("inicio", aInstante(sumarDias(hoy, 1), "00:00"))
          .order("inicio")
          .limit(10),
        // Su fila completa, para saber si la barbería le propuso una foto (0015).
        supabase.from("estilistas").select("*").eq("id", estilista.id).maybeSingle(),
      ])
    : [{ data: null }, { data: null }, { data: null }];
  const fotoPropuesta = (dYo as { foto_propuesta?: string | null } | null)?.foto_propuesta ?? null;
  const citasHoy = (dHoy ?? []) as unknown as Cita[];
  const porConfirmar = (dPorConfirmar ?? []) as unknown as Cita[];
  const ahora = Date.now();
  const filaCita = (c: Cita, conDia = false) => {
    const hecha = c.estado === "completada";
    const d = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date(c.inicio));
    return (
      <li key={c.id}>
        <Link href={`/agenda/cita/${c.id}`}>
          <span className="hora" style={{ color: hecha ? "var(--tinta-400)" : undefined }}>
            {conDia ? `${etiquetaDia(d).corto} ${etiquetaDia(d).numero}` : horaLocal(c.inicio)}
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ display: "block", fontSize: 14, color: hecha ? "var(--tinta-400)" : undefined }}>
              {c.servicio?.nombre ?? "Cita"} · {c.cliente?.nombre?.split(" ")[0] ?? "Sin cliente"}
            </strong>
            <span className="meta">
              {conDia ? horaLocal(c.inicio) : hecha ? "Completada" : c.estado === "por_confirmar" ? "Por confirmar" : Date.parse(c.fin) < ahora ? "Ya pasó" : "Confirmada"}
            </span>
          </span>
          <Icono nombre="siguiente" tamano={16} />
        </Link>
      </li>
    );
  };
  const siguiente = citasHoy.find((c) => c.estado !== "completada" && Date.parse(c.fin) >= ahora);

  return (
    <main className="pantalla ancha">
      <ActualizarEnVivo salonId={salon.id} />
      <div className="contenido">
        {esBarbero && (
          <>
            <div>
              <h1 className="titulo">Hola, {estilista.nombre.split(" ")[0]}</h1>
              <p className="subtitulo">{fechaLarga(hoy)}</p>
            </div>
            {sp.bienvenida && (
              <p className="aviso aviso-exito" role="status" style={{ margin: 0 }}>
                Ya eres parte del equipo de {salon.nombre}. Aquí ves tus citas de hoy y tu agenda.
              </p>
            )}
            {fotoPropuesta && (
              <Link href="/cuenta/perfil#foto-propuesta" className="tarjeta tarjeta-aviso propuesta-foto enlace-tarjeta">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={fotoPropuesta} alt="" className="propuesta-miniatura" />
                <span style={{ minWidth: 0, flex: 1 }}>
                  <strong style={{ display: "block" }}>{salon.nombre} propone una foto para tu perfil</strong>
                  <span className="meta">Tócala para verla y decidir si la usas.</span>
                </span>
                <Icono nombre="siguiente" tamano={18} />
              </Link>
            )}
            {porConfirmar.length > 0 && (
              <section className="tarjeta tarjeta-aviso" aria-labelledby="por-confirmar">
                <h2 id="por-confirmar" className="etiqueta">
                  {porConfirmar.length === 1 ? "1 reserva por confirmar" : `${porConfirmar.length} reservas por confirmar`}
                </h2>
                <ul className="lista-citas">{porConfirmar.map((c) => filaCita(c, true))}</ul>
              </section>
            )}
            <section className="tarjeta" aria-labelledby="citas-hoy">
              <div className="fila-separada">
                <h2 id="citas-hoy" className="etiqueta">
                  {citasHoy.length === 0 ? "Tus citas de hoy" : `Tus citas de hoy · ${citasHoy.length}`}
                </h2>
                {siguiente && <span className="meta">Siguiente: {horaLocal(siguiente.inicio)}</span>}
              </div>
              {citasHoy.length > 0 ? (
                <ul className="lista-citas">{citasHoy.map((c) => filaCita(c))}</ul>
              ) : (
                <p className="meta" style={{ margin: 0 }}>No tienes citas hoy.</p>
              )}
            </section>
          </>
        )}
        <div className="fila-separada">
          <div>
            {esBarbero ? (
              <h2 className="titulo" style={{ fontSize: 22 }}>Tu agenda</h2>
            ) : (
              <h1 className="titulo">Agenda</h1>
            )}
            <p className="subtitulo">{titulo}</p>
          </div>
          <div className="fila" style={{ gap: 6 }}>
            {!enEsteRango && (
              <Link className="chip" href={consulta(hoy)}>
                Hoy
              </Link>
            )}
            <Link className="boton-icono" href={consulta(paso(-1))} aria-label={`${nombrePaso} anterior`}>
              <Icono nombre="atras" tamano={18} />
            </Link>
            <Link className="boton-icono" href={consulta(paso(1))} aria-label={`${nombrePaso} siguiente`}>
              <Icono nombre="siguiente" tamano={18} />
            </Link>
          </div>
        </div>

        <nav className="segmentado vistas-agenda" aria-label="Ver agenda por">
          {VISTAS.map((v) => (
            <Link key={v.clave} href={consulta(dia, v.clave)} aria-current={v.clave === vista ? "page" : undefined}>
              {v.texto}
            </Link>
          ))}
        </nav>

        {vista === "dia" && (
        <nav className="tira-dias" aria-label="Elegir día">
          {dias.map((d) => {
            const { corto, numero } = etiquetaDia(d);
            return (
              <Link
                key={d}
                href={consulta(d)}
                className={`dia-chip${d === dia ? " activo" : ""}${(verTodos ? equipo.some((e) => e.horarios.some((h) => h.dia === diaSemana(d))) : estilista.horarios.some((h) => h.dia === diaSemana(d))) ? "" : " descansa"}`}
                aria-current={d === dia ? "date" : undefined}
              >
                <span>{d === hoy ? "Hoy" : corto}</span>
                <strong>{numero}</strong>
                <i className={`punto-dia${conCitas.has(d) ? " lleno" : ""}`} aria-hidden="true" />
              </Link>
            );
          })}
        </nav>
        )}

        {!esBarbero && equipo.length > 1 && (
          <nav className="chips-equipo" aria-label="Elegir estilista">
            <Link href={`/agenda?vista=${vista}&dia=${dia}&e=todos`} className={`chip${verTodos ? " activo" : ""}`} aria-current={verTodos ? "true" : undefined}>
              Todos
            </Link>
            {equipo.map((e) => (
              <Link key={e.id} href={`/agenda?vista=${vista}&dia=${dia}&e=${e.id}`} className={`chip${!verTodos && e.id === estilista.id ? " activo" : ""}`}>
                {cortos.get(e.id)}
              </Link>
            ))}
          </nav>
        )}

        <div className="fila acciones-agenda" style={{ gap: 10 }}>
          <Link className="btn" href={`/agenda/nueva?dia=${diaParaAgendar}${verTodos ? "" : `&e=${estilista.id}`}`}>
            Nueva cita
          </Link>
          <Link className="btn btn-sec" href={`/agenda/bloquear?dia=${dia}${verTodos ? "" : `&e=${estilista.id}`}`}>
            Bloquear horario
          </Link>
        </div>

        {citaCancelada && (
          <form action={cambiarEstado} className="aviso-deshacer" role="status">
            <span>Cita cancelada.</span>
            <input type="hidden" name="id" value={citaCancelada} />
            <input type="hidden" name="estado" value="confirmada" />
            <button type="submit">Deshacer</button>
          </form>
        )}
        {sp.aviso === "modificada" && (
          <p className="aviso aviso-exito" role="status" style={{ margin: 0 }}>Cita modificada.</p>
        )}
        {sp.aviso === "ocupado" && (
          <p className="aviso aviso-error" role="alert">No se pudo deshacer: ese horario ya lo ocupa otra cita.</p>
        )}

        {verTodos && vista === "semana" && (
          <EquipoSemana
            dias={diasVista}
            hoy={hoy}
            equipo={barberos}
            citas={citas as unknown as CitaEquipo[]}
            enlaceDia={(d) => consulta(d, "dia")}
            enlaceNueva={(e, d) => `/agenda/nueva?dia=${d}&e=${e}`}
          />
        )}
        {verTodos && vista === "dia" && (
          <>
            <p className="meta" style={{ margin: 0 }}>
              {pasado ? "Este día ya pasó. Puedes consultarlo, pero las citas nuevas son de hoy en adelante." : "Una columna por barbero. Toca una hora libre en su columna para agendar ahí."}
            </p>
            <EquipoDia
              dia={dia}
              hoy={hoy}
              equipo={barberos}
              citas={citas as unknown as CitaEquipo[]}
              bloqueos={bloqueos as unknown as BloqueoEquipo[]}
              enlaceNueva={(e, h) => `/agenda/nueva?dia=${dia}&e=${e}&hora=${h}`}
            />
          </>
        )}
        {!verTodos && vista === "semana" && (
          <VistaSemana
            dias={diasVista}
            hoy={hoy}
            horarios={estilista.horarios}
            citas={citas}
            bloqueos={bloqueos}
            enlaceDia={(d) => consulta(d, "dia")}
            enlaceNueva={(d, h) => `/agenda/nueva?dia=${d}&e=${estilista.id}&hora=${h}`}
          />
        )}
        {vista === "mes" && (
          <VistaMes
            dias={diasVista}
            mes={dia.slice(0, 7)}
            hoy={hoy}
            diasQueTrabaja={verTodos ? [...new Set(equipo.flatMap((e) => e.horarios.map((h) => h.dia)))] : estilista.horarios.map((h) => h.dia)}
            citas={citas}
            enlaceDia={(d) => consulta(d, "dia")}
            quien={verTodos ? (c) => cortos.get((c as unknown as CitaEquipo).estilista_id) ?? null : undefined}
          />
        )}

        {!verTodos && vista === "dia" && (
        <>
        <p className="meta" style={{ margin: 0 }}>
          {pasado
            ? "Este día ya pasó. Puedes consultarlo, pero las citas nuevas son de hoy en adelante."
            : horario
            ? `${estilista.nombre.split(" ")[0]} atiende de ${horario.inicio.slice(0, 5)} a ${horario.fin.slice(0, 5)} · ${textoLibre}. Toca una hora libre para agendar.`
            : `${estilista.nombre.split(" ")[0]} descansa este día. No se pueden agendar citas.`}
        </p>

        <div className="linea-tiempo" style={{ height: franjas.length * ALTO_MEDIA_HORA }}>
          {franjas.map((m) =>
            dentroDeHorario(m) && !pasado ? (
              <Link
                key={m}
                href={`/agenda/nueva?dia=${dia}&e=${estilista.id}&hora=${deMinutos(m)}`}
                className={`franja${m % 60 === 0 ? " en-punto" : ""}`}
                style={{ top: y(m), height: ALTO_MEDIA_HORA }}
                aria-label={`Agendar a las ${deMinutos(m)}`}
              >
                <span>{m % 60 === 0 ? deMinutos(m) : ""}</span>
              </Link>
            ) : (
              <div
                key={m}
                className={`franja${m % 60 === 0 ? " en-punto" : ""}${dentroDeHorario(m) ? "" : " fuera"}`}
                style={{ top: y(m), height: ALTO_MEDIA_HORA }}
                aria-hidden="true"
              >
                <span>{m % 60 === 0 ? deMinutos(m) : ""}</span>
              </div>
            ),
          )}

          {bloqueos.map((b) => {
            const a = Math.max(inicioVista, minutosDe(b.inicio));
            const z = Math.min(finVista, minutosDe(b.fin) || 24 * 60);
            return (
              <div key={b.id} className="bloque bloqueo" style={{ top: y(a) + 2, height: Math.max(y(z) - y(a) - 4, 28) }}>
                <div>
                  <strong>{b.motivo || "Bloqueado"}</strong>
                  <span>
                    {horaLocal(b.inicio)} a {horaLocal(b.fin)}
                  </span>
                </div>
                <form action={quitarBloqueo}>
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="dia" value={dia} />
                  <input type="hidden" name="estilista_id" value={estilista.id} />
                  <button type="submit" aria-label="Quitar bloqueo">Quitar</button>
                </form>
              </div>
            );
          })}

          {citas.map((c) => {
            const a = minutosDe(c.inicio);
            const z = minutosDe(c.fin) || 24 * 60;
            const style = { top: y(a) + 2, height: Math.max(y(z) - y(a) - 4, 28) };
            const titulo = `${horaLocal(c.inicio)} · ${c.servicio?.nombre ?? "Cita"}`;
            const detalle = `${c.cliente?.nombre ?? "Sin cliente"}${ESTADO_TEXTO[c.estado] ? ` · ${ESTADO_TEXTO[c.estado]}` : ""}`;
            if (c.estado === "confirmada" || c.estado === "por_confirmar") {
              return (
                <BloqueCita
                  key={c.id}
                  id={c.id}
                  estado={c.estado}
                  titulo={titulo}
                  detalle={detalle}
                  resumen={`${c.servicio?.nombre ?? "Cita"}${c.cliente ? ` de ${c.cliente.nombre.split(" ")[0]}` : ""}, ${fechaLarga(dia).toLowerCase()} a las ${horaLocal(c.inicio)}`}
                  style={style}
                />
              );
            }
            return (
              <Link key={c.id} href={`/agenda/cita/${c.id}`} className={`bloque cita ${c.estado}`} style={style}>
                <strong>{titulo}</strong>
                <span>{detalle}</span>
              </Link>
            );
          })}
        </div>
        </>
        )}

      </div>
      <BarraBarberia activa={esBarbero ? "hoy" : "agenda"} />
    </main>
  );
}
