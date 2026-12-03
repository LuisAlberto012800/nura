"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sesionActual } from "@/lib/sesion";
import { limpiarTelefono, salonDelUsuario } from "@/lib/salon";
import { aInstante, aMinutos, deMinutos, diaSemana, esDiaValido, hoyLocal, minutosAhora } from "@/lib/tiempo";
import { dentroDeTurno, textoTurnos, turnosDelDia, type Turno } from "@/lib/disponibilidad";

const EN_PLURAL = ["los domingos", "los lunes", "los martes", "los miércoles", "los jueves", "los viernes", "los sábados"];

export type EstadoAgenda = { error?: string };

async function contexto() {
  const { supabase, user } = await sesionActual();
  if (!user) redirect("/entrar");
  const salon = await salonDelUsuario(supabase, user.id);
  if (!salon) redirect("/alta");
  return { supabase, user, salon };
}

// El barbero solo agenda o bloquea en su propia agenda; el encargado, en la de todos.
async function esSuAgenda(supabase: Awaited<ReturnType<typeof contexto>>["supabase"], salon: { id: string; rol: string }, usuarioId: string, estilistaId: string) {
  if (salon.rol === "dueno") return true;
  const { data } = await supabase.from("estilistas").select("id").eq("id", estilistaId).eq("salon_id", salon.id).eq("usuario_id", usuarioId).maybeSingle();
  return !!data;
}

const HORA = /^\d{2}:\d{2}$/;

function volver(dia: string, estilista: string, extra = "") {
  revalidatePath("/", "layout");
  redirect(`/agenda?dia=${dia}&e=${estilista}${extra}`);
}

// Revisa y arma los datos de una cita (nueva o modificada). El empalme con
// otra cita lo impide la base de datos; aquí se revisa todo lo demás.
async function prepararCita(form: FormData) {
  const dia = String(form.get("dia") ?? "");
  const hora = String(form.get("hora") ?? "");
  const estilistaId = String(form.get("estilista_id") ?? "");
  const servicioId = String(form.get("servicio_id") ?? "");
  const modoCliente = String(form.get("modo_cliente") ?? "nuevo");
  const clienteId = String(form.get("cliente_id") ?? "");
  const nombre = String(form.get("cliente_nombre") ?? "").trim();
  const telefonoTexto = String(form.get("cliente_telefono") ?? "").trim();
  const notas = String(form.get("notas") ?? "").trim() || null;

  if (!esDiaValido(dia) || !HORA.test(hora)) return { error: "Elige el día y la hora." };
  if (!estilistaId) return { error: "Elige quién atiende." };
  if (!servicioId) return { error: "Elige el servicio." };
  if (dia < hoyLocal()) return { error: "Ese día ya pasó. Elige hoy o un día próximo." };
  if (dia === hoyLocal() && aMinutos(hora) < minutosAhora() - 30) return { error: "Esa hora ya pasó. Elige una hora más tarde." };

  const { supabase, user, salon } = await contexto();
  if (!(await esSuAgenda(supabase, salon, user.id, estilistaId))) return { error: "Solo puedes agendar en tu propia agenda." };

  const { data: estilista } = await supabase
    .from("estilistas")
    .select("nombre, horarios(dia, inicio, fin)")
    .eq("id", estilistaId)
    .eq("salon_id", salon.id)
    .eq("activo", true)
    .maybeSingle();
  if (!estilista) return { error: "Esa persona ya no está en tu equipo. Elige a otra." };
  const nombreCorto = estilista.nombre.split(" ")[0];
  const turnos = turnosDelDia((estilista.horarios ?? []) as Turno[], dia);
  if (turnos.length === 0) return { error: `${nombreCorto} descansa ${EN_PLURAL[diaSemana(dia)]}. Elige otro día o cambia quién atiende.` };

  const { data: servicio } = await supabase
    .from("servicios")
    .select("duracion_min, precio")
    .eq("id", servicioId)
    .eq("salon_id", salon.id)
    .maybeSingle();
  if (!servicio) return { error: "Ese servicio ya no existe. Elige otro." };

  if (!dentroDeTurno(turnos, hora, servicio.duracion_min)) {
    return { error: `La cita quedaría fuera del horario de ${nombreCorto}, que ese día atiende de ${textoTurnos(turnos)}. Elige otra hora.` };
  }
  const inicio = aInstante(dia, hora);
  const fin = aInstante(dia, deMinutos(aMinutos(hora) + servicio.duracion_min));

  const { data: choque } = await supabase
    .from("bloqueos")
    .select("id")
    .eq("salon_id", salon.id)
    .eq("estilista_id", estilistaId)
    .lt("inicio", fin)
    .gt("fin", inicio)
    .limit(1);
  if (choque && choque.length > 0) return { error: "Ese horario está bloqueado. Elige otra hora o quita el bloqueo." };

  // Cliente: uno de la lista, o uno nuevo (si su teléfono ya existe, se usa ese).
  let idCliente: string | null = null;
  if (modoCliente === "existente") {
    if (!clienteId) return { error: "Elige al cliente de la lista." };
    idCliente = clienteId;
  } else {
    if (nombre.length < 1) return { error: "Escribe el nombre del cliente." };
    const telefono = telefonoTexto ? limpiarTelefono(telefonoTexto) : null;
    if (telefonoTexto && !telefono) return { error: "El teléfono debe tener 10 dígitos, por ejemplo 33 1234 5678." };
    if (telefono) {
      const { data: existente } = await supabase
        .from("clientes")
        .select("id")
        .eq("salon_id", salon.id)
        .eq("telefono", telefono)
        .maybeSingle();
      if (existente) idCliente = existente.id;
    }
    if (!idCliente) {
      const { data: nuevo, error } = await supabase
        .from("clientes")
        .insert({ salon_id: salon.id, nombre, telefono, origen: "manual" })
        .select("id")
        .single();
      if (error || !nuevo) return { error: "No pudimos guardar al cliente. Intenta de nuevo." };
      idCliente = nuevo.id;
    }
  }

  return {
    supabase,
    salon,
    dia,
    estilistaId,
    datos: { estilista_id: estilistaId, cliente_id: idCliente, servicio_id: servicioId, inicio, fin, precio: servicio.precio, notas },
  };
}

const EMPALME = "Ese horario se empalma con otra cita. Elige otra hora.";

export async function crearCita(_: EstadoAgenda, form: FormData): Promise<EstadoAgenda> {
  const r = await prepararCita(form);
  if ("error" in r) return { error: r.error };
  const { error } = await r.supabase.from("citas").insert({ ...r.datos, salon_id: r.salon.id, estado: "confirmada" });
  if (error) return { error: error.code === "23P01" ? EMPALME : "No pudimos guardar la cita. Intenta de nuevo." };
  volver(r.dia, r.estilistaId);
  return {};
}

// Modificar: cambia día, hora, servicio, quién atiende o cliente. El precio se
// actualiza al del servicio elegido.
export async function modificarCita(_: EstadoAgenda, form: FormData): Promise<EstadoAgenda> {
  const id = String(form.get("cita_id") ?? "");
  const r = await prepararCita(form);
  if ("error" in r) return { error: r.error };
  const { data, error } = await r.supabase
    .from("citas")
    .update(r.datos)
    .eq("id", id)
    .eq("salon_id", r.salon.id)
    .in("estado", ["por_confirmar", "confirmada"])
    .select("id");
  if (error) return { error: error.code === "23P01" ? EMPALME : "No pudimos guardar los cambios. Intenta de nuevo." };
  if (!data?.length) return { error: "Esta cita ya no se puede modificar porque se completó o se canceló." };
  volver(r.dia, r.estilistaId, "&aviso=modificada");
  return {};
}

export async function cambiarEstado(form: FormData) {
  const id = String(form.get("id") ?? "");
  const estado = String(form.get("estado") ?? "");
  if (!["completada", "no_asistio", "cancelada", "confirmada"].includes(estado)) return;
  const { supabase, salon } = await contexto();

  const { data: cita } = await supabase
    .from("citas")
    .select("id, inicio, estilista_id, cliente_id")
    .eq("id", id)
    .eq("salon_id", salon.id)
    .maybeSingle();
  if (!cita) redirect("/agenda");

  const { error } = await supabase.from("citas").update({ estado }).eq("id", id).eq("salon_id", salon.id);
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date(cita.inicio));

  if (error) {
    // Al deshacer una cancelación, el horario pudo haberse ocupado mientras tanto.
    volver(dia, cita.estilista_id, error.code === "23P01" ? "&aviso=ocupado" : "&aviso=error");
  }
  if (estado === "completada" && cita.cliente_id) {
    await supabase.from("clientes").update({ ultima_visita: dia }).eq("id", cita.cliente_id).eq("salon_id", salon.id);
  }
  // Confirmar desde Hoy deja a la persona en Hoy.
  if (!error && form.get("volver") === "/hoy") {
    revalidatePath("/", "layout");
    redirect("/hoy");
  }
  volver(dia, cita.estilista_id, estado === "cancelada" ? `&cancelada=${id}` : "");
}

export async function crearBloqueo(_: EstadoAgenda, form: FormData): Promise<EstadoAgenda> {
  const dia = String(form.get("dia") ?? "");
  const estilistaId = String(form.get("estilista_id") ?? "");
  const desde = String(form.get("desde") ?? "");
  const hasta = String(form.get("hasta") ?? "");
  const motivo = String(form.get("motivo") ?? "").trim() || null;

  if (!esDiaValido(dia) || !estilistaId) return { error: "Elige el día y a quién bloquear." };
  if (!HORA.test(desde) || !HORA.test(hasta)) return { error: "Elige las horas." };
  if (aMinutos(hasta) <= aMinutos(desde)) return { error: "La hora final debe ser después de la inicial." };

  const { supabase, user, salon } = await contexto();
  if (!(await esSuAgenda(supabase, salon, user.id, estilistaId))) return { error: "Solo puedes bloquear horas de tu propia agenda." };
  const inicio = aInstante(dia, desde);
  const fin = aInstante(dia, hasta);

  const { data: citas } = await supabase
    .from("citas")
    .select("id")
    .eq("salon_id", salon.id)
    .eq("estilista_id", estilistaId)
    .in("estado", ["confirmada", "por_confirmar"])
    .lt("inicio", fin)
    .gt("fin", inicio)
    .limit(1);
  if (citas && citas.length > 0) return { error: "Hay una cita en ese horario. Cámbiala o cancélala antes de bloquearlo." };

  const { error } = await supabase
    .from("bloqueos")
    .insert({ salon_id: salon.id, estilista_id: estilistaId, inicio, fin, motivo });
  if (error) return { error: "No pudimos bloquear el horario. Intenta de nuevo." };

  volver(dia, estilistaId);
  return {};
}

export async function quitarBloqueo(form: FormData) {
  const id = String(form.get("id") ?? "");
  const dia = String(form.get("dia") ?? "");
  const estilistaId = String(form.get("estilista_id") ?? "");
  const { supabase, salon } = await contexto();
  await supabase.from("bloqueos").delete().eq("id", id).eq("salon_id", salon.id);
  volver(dia, estilistaId);
}
