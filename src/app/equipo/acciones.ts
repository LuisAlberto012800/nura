"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sesionActual } from "@/lib/sesion";
import { limpiarTelefono, salonDelUsuario } from "@/lib/salon";
import { borrarFoto, fotoDelSalon } from "@/lib/fotos";
import { DIAS, HORAS } from "@/lib/horarios";
import { dentroDeTurno, turnosDelDia } from "@/lib/disponibilidad";
import { aInstante, diaLocal, etiquetaDia, horaLocal, hoyLocal } from "@/lib/tiempo";

export type EstadoEquipo = { error?: string; ok?: boolean; conflictos?: string[] };

// Las pantallas de agenda, Hoy y la página pública leen el horario: se refrescan todas.
function refrescar() {
  revalidatePath("/", "layout");
}

async function contexto() {
  const { supabase, user } = await sesionActual();
  if (!user) redirect("/entrar");
  const salon = await salonDelUsuario(supabase, user.id);
  if (!salon) redirect("/alta");
  return { supabase, salon, user };
}

function leerDatos(form: FormData) {
  const nombre = String(form.get("nombre") ?? "").trim();
  const especialidades = String(form.get("especialidades") ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean)
    .slice(0, 6);
  const acerca = String(form.get("acerca") ?? "").trim() || null;
  return { nombre, especialidades, acerca };
}

function validar({ nombre, acerca }: ReturnType<typeof leerDatos>): string | null {
  if (nombre.length < 2) return "Escribe el nombre del estilista.";
  if (acerca && acerca.length > 600) return "Acerca de su trabajo lleva hasta 600 letras.";
  return null;
}

export async function crearEstilista(_: EstadoEquipo, form: FormData): Promise<EstadoEquipo> {
  const datos = leerDatos(form);
  const error = validar(datos);
  if (error) return { error };

  const { supabase, salon } = await contexto();
  const { data, error: errorDb } = await supabase
    .from("estilistas")
    .insert({ salon_id: salon.id, nombre: datos.nombre, especialidades: datos.especialidades })
    .select("id")
    .single();
  if (errorDb || !data) return { error: "No pudimos agregar al estilista. Intenta de nuevo." };

  refrescar();
  // creado=1: recién creado, su ficha no ofrece todavía ligar una cuenta.
  redirect(`/equipo/${data.id}?creado=1`);
}

// Guarda los datos del estilista y su horario de la semana.
export async function guardarEstilista(_: EstadoEquipo, form: FormData): Promise<EstadoEquipo> {
  const id = String(form.get("id") ?? "");
  // Desde "Mi perfil" el encargado o el barbero independiente cambia solo su horario.
  const soloHorario = form.get("solo_horario") === "si";
  const datos = leerDatos(form);
  const error = soloHorario ? null : validar(datos);
  if (error) return { error };

  const filas: { dia: number; inicio: string; fin: string }[] = [];
  for (const d of DIAS) {
    if (form.get(`atiende_${d.valor}`) !== "on") continue;
    const inicio = String(form.get(`inicio_${d.valor}`) ?? "");
    const fin = String(form.get(`fin_${d.valor}`) ?? "");
    if (!HORAS.includes(inicio) || !HORAS.includes(fin)) return { error: `Revisa las horas del ${d.texto.toLowerCase()}.` };
    if (fin <= inicio) return { error: `El ${d.texto.toLowerCase()} la hora de salida debe ser después de la de entrada.` };
    filas.push({ dia: d.valor, inicio, fin });
  }

  const { supabase, salon } = await contexto();

  // Antes de guardar: ¿quedan citas futuras fuera del nuevo horario?
  if (form.get("confirmar") !== "si") {
    const { data: futuras } = await supabase
      .from("citas")
      .select("inicio, fin, cliente:clientes(nombre)")
      .eq("salon_id", salon.id)
      .eq("estilista_id", id)
      .in("estado", ["por_confirmar", "confirmada"])
      .gte("inicio", aInstante(hoyLocal(), "00:00"))
      .order("inicio")
      .limit(500);
    const fuera = ((futuras ?? []) as unknown as { inicio: string; fin: string; cliente: { nombre: string } | null }[]).filter((c) => {
      const dia = diaLocal(c.inicio);
      const duracion = Math.round((Date.parse(c.fin) - Date.parse(c.inicio)) / 60000);
      return !dentroDeTurno(turnosDelDia(filas, dia), horaLocal(c.inicio), duracion);
    });
    if (fuera.length > 0) {
      return {
        conflictos: fuera.map((c) => {
          const dia = diaLocal(c.inicio);
          const { corto, numero } = etiquetaDia(dia);
          return `${corto} ${numero} · ${horaLocal(c.inicio)} · ${c.cliente?.nombre ?? "Sin cliente"}`;
        }),
      };
    }
  }

  // Los horarios solo los cambia el encargado (en un equipo, el barbero no).
  if (salon.rol !== "dueno") return { error: "Tu horario lo pone el encargado de tu barbería." };

  if (!soloHorario) {
    const cambiar = (campos: Record<string, unknown>) => supabase.from("estilistas").update(campos).eq("id", id).eq("salon_id", salon.id);
    let { error: errorDatos } = await cambiar({ nombre: datos.nombre, especialidades: datos.especialidades, acerca: datos.acerca });
    // Sin la actualización 0011 todavía no existe "acerca": se guarda lo demás.
    if (errorDatos) ({ error: errorDatos } = await cambiar({ nombre: datos.nombre, especialidades: datos.especialidades }));
    if (errorDatos) return { error: "No pudimos guardar los datos. Intenta de nuevo." };
  }

  // El horario se reemplaza completo: se borra el anterior y se escribe el nuevo.
  const { error: errorBorrar } = await supabase.from("horarios").delete().eq("estilista_id", id).eq("salon_id", salon.id);
  if (errorBorrar) return { error: "No pudimos actualizar el horario. Intenta de nuevo." };
  if (filas.length > 0) {
    const { error: errorHorario } = await supabase
      .from("horarios")
      .insert(filas.map((f) => ({ ...f, salon_id: salon.id, estilista_id: id })));
    if (errorHorario) return { error: "El horario no se guardó completo. Vuelve a tocar Guardar." };
  }

  refrescar();
  return { ok: true };
}

// Dar de baja no borra a nadie: dejar de mostrarlo conserva su historial de
// citas y trabajos. Para borrarlo del todo está eliminarEstilista.
export async function cambiarActivo(form: FormData) {
  const id = String(form.get("id") ?? "");
  const activo = form.get("activo") === "true";
  const { supabase, salon } = await contexto();
  // Si ya no trabaja aquí, también pierde el acceso a la agenda y los clientes.
  // Las dos cosas van al mismo tiempo para que tarde menos.
  await Promise.all([
    activo ? supabase.rpc("quitar_acceso", { p_estilista: id }) : Promise.resolve(),
    supabase.from("estilistas").update({ activo: !activo }).eq("id", id).eq("salon_id", salon.id),
  ]);
  refrescar();
}

// Quitar por completo a alguien que ya no trabaja aquí: se borran su perfil,
// su horario, sus bloqueos y su historial de citas. Sus trabajos se quedan
// en el portafolio de la barbería, sin su nombre. Solo el encargado, solo
// barberos dados de baja y sin citas pendientes.
export async function eliminarEstilista(_: EstadoEquipo, form: FormData): Promise<EstadoEquipo> {
  const id = String(form.get("id") ?? "");
  const { supabase, salon, user } = await contexto();
  if (salon.rol !== "dueno") return { error: "Solo el encargado puede eliminar barberos." };

  const { data: estilista } = await supabase
    .from("estilistas")
    .select("id, nombre, activo, usuario_id")
    .eq("id", id)
    .eq("salon_id", salon.id)
    .maybeSingle();
  if (!estilista) return { error: "Este barbero ya no está en tu equipo." };
  if (estilista.usuario_id && estilista.usuario_id === user.id) {
    return { error: "Este es tu propio perfil. No puedes eliminarte del equipo de tu barbería." };
  }

  const { count } = await supabase
    .from("citas")
    .select("id", { count: "exact", head: true })
    .eq("salon_id", salon.id)
    .eq("estilista_id", id)
    .in("estado", ["por_confirmar", "confirmada"])
    .gte("inicio", new Date().toISOString());
  if (count) {
    return {
      error: `Tiene ${count} ${count === 1 ? "cita pendiente" : "citas pendientes"}. Muévelas a otro barbero o cancélalas antes de eliminarlo.`,
    };
  }

  if (estilista.usuario_id) await supabase.rpc("quitar_acceso", { p_estilista: id });
  const { error } = await supabase.from("estilistas").delete().eq("id", id).eq("salon_id", salon.id);
  if (error) return { error: "No pudimos eliminarlo. Intenta de nuevo en un momento." };

  refrescar();
  redirect("/equipo?eliminado=1");
}

// Solicitud de un barbero para unirse. Se puede ligar a un perfil que ya existe
// (para conservar su horario e historial) o crear uno nuevo.
export async function responderSolicitud(form: FormData) {
  const id = String(form.get("solicitud") ?? "");
  const aceptar = form.get("respuesta") === "aceptar";
  const estilista = String(form.get("estilista") ?? "") || null;
  const { supabase } = await contexto();
  const { data } = await supabase.rpc("responder_solicitud", { p_solicitud: id, p_aceptar: aceptar, p_estilista: estilista });
  refrescar();
  if (aceptar && data) redirect(`/equipo/${data}?nuevo=1`);
}

// ---------- Invitar por celular a un barbero que ya tiene cuenta ---------
export type EstadoInvitar = { enviada?: string; error?: string; sinCuenta?: string };

const ERRORES_INVITAR: Record<string, string> = {
  celular_invalido: "Escribe los 10 dígitos de su celular.",
  celular_no_encontrado: "Ese celular no tiene cuenta en Nura. Mándale el enlace para que se registre.",
  celular_repetido: "Hay más de una cuenta con ese celular. Pídele que te mande su solicitud desde Nura, en Únete a tu barbería, con el código CODIGO.",
  eres_tu: "Ese es tu celular.",
  ya_es_parte: "Ya es parte de tu equipo.",
  en_otra_barberia: "Ya está en el equipo de otra barbería en Nura. Tiene que salir de esa primero, desde su Mi perfil.",
  perfil_ocupado: "Ese perfil ya está ligado a otra cuenta.",
  demasiadas_invitaciones: "Tienes muchas invitaciones sin responder. Cancela alguna antes de mandar otra.",
  sin_permiso: "Solo el encargado puede invitar barberos.",
};

export async function invitarPorCelular(_: EstadoInvitar, form: FormData): Promise<EstadoInvitar> {
  const celular = limpiarTelefono(String(form.get("celular") ?? ""));
  if (!celular) return { error: ERRORES_INVITAR.celular_invalido };
  const estilista = String(form.get("estilista") ?? "") || null;
  const { supabase, salon } = await contexto();
  const { data, error } = await supabase.rpc("invitar_por_celular", { p_salon: salon.id, p_celular: celular, p_estilista: estilista });
  if (error) {
    const clave = Object.keys(ERRORES_INVITAR).find((k) => error.message.includes(k));
    if (!clave) return { error: "No pudimos mandar la invitación. Revisa que la actualización 0015 esté corrida e intenta de nuevo." };
    // La opción del enlace solo cuando ninguna cuenta tiene ese celular.
    if (clave === "celular_no_encontrado") return { error: ERRORES_INVITAR[clave], sinCuenta: `${celular.slice(0, 2)}\u00a0${celular.slice(2, 6)}\u00a0${celular.slice(6)}` };
    return { error: ERRORES_INVITAR[clave].replace("CODIGO", salon.slug) };
  }
  revalidatePath("/equipo");
  return { enviada: String(data ?? "") || "tu barbero" };
}

export async function cancelarInvitacion(form: FormData) {
  const id = String(form.get("invitacion") ?? "");
  const { supabase } = await contexto();
  await supabase.rpc("cancelar_invitacion", { p_solicitud: id });
  revalidatePath("/equipo");
}

// ---------- Foto del barbero en la página de la barbería -----------------
// Sin cuenta: el encargado la pone directo. Con cuenta: queda como propuesta
// hasta que el barbero la acepte (la base de datos lo asegura también).
export async function guardarFotoBarbero(id: string, url: string | null): Promise<{ error?: string; propuesta?: boolean }> {
  const { supabase, salon, user } = await contexto();
  if (salon.rol !== "dueno") return { error: "Solo el encargado cambia la foto de su equipo." };
  if (url && !fotoDelSalon(url, salon.id)) return { error: "No pudimos guardar la foto. Intenta de nuevo." };
  const { data: e } = await supabase.from("estilistas").select("*").eq("id", id).eq("salon_id", salon.id).maybeSingle();
  if (!e) return { error: "Este barbero ya no está en tu equipo." };
  const fila = e as { usuario_id: string | null; foto_url: string | null; foto_propuesta?: string | null };

  if (fila.usuario_id && fila.usuario_id !== user.id) {
    if (!url) return { error: "Esa foto solo la puede quitar quien la usa, desde su perfil." };
    if (!("foto_propuesta" in fila)) return { error: "Para proponerle una foto falta correr la actualización 0015 en Supabase." };
    const { error } = await supabase.from("estilistas").update({ foto_propuesta: url }).eq("id", id).eq("salon_id", salon.id);
    if (error) return { error: "No pudimos guardar la foto. Intenta de nuevo." };
    if (fila.foto_propuesta && fila.foto_propuesta !== url) await borrarFoto(supabase, salon.id, fila.foto_propuesta);
    revalidatePath(`/equipo/${id}`);
    return { propuesta: true };
  }

  const { error } = await supabase.from("estilistas").update({ foto_url: url }).eq("id", id).eq("salon_id", salon.id);
  if (error) return { error: "No pudimos guardar la foto. Intenta de nuevo." };
  if (fila.foto_url && fila.foto_url !== url) await borrarFoto(supabase, salon.id, fila.foto_url);
  refrescar();
  return {};
}

// El encargado retira la foto que le propuso al barbero.
export async function retirarPropuesta(form: FormData) {
  const id = String(form.get("id") ?? "");
  const { supabase, salon } = await contexto();
  const { data } = await supabase.from("estilistas").select("foto_propuesta").eq("id", id).eq("salon_id", salon.id).maybeSingle();
  await supabase.from("estilistas").update({ foto_propuesta: null }).eq("id", id).eq("salon_id", salon.id);
  await borrarFoto(supabase, salon.id, (data as { foto_propuesta?: string | null } | null)?.foto_propuesta);
  revalidatePath(`/equipo/${id}`);
}
