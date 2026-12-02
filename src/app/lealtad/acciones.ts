"use server";

import { revalidatePath } from "next/cache";
import { contextoBarberia, contextoEncargado } from "@/lib/sesion";
import { ESPACIOS_MAX, ESPACIOS_MIN } from "@/lib/lealtad";

export type EstadoTarjeta = { error?: string; ok?: boolean };

const limpiar = (t: unknown) => String(t ?? "").replace(/\s+/g, " ").trim();

export async function crearTarjeta(_: EstadoTarjeta, form: FormData): Promise<EstadoTarjeta> {
  const nombre = limpiar(form.get("nombre"));
  const espacios = Number(form.get("espacios"));
  const sellos = form.getAll("b_sello").map(Number);
  const textos = form.getAll("b_texto").map(limpiar);
  const beneficios = textos.map((descripcion, i) => ({ descripcion, en_sello: sellos[i] })).filter((b) => b.descripcion);

  if (nombre.length < 2 || nombre.length > 60) return { error: "Ponle un nombre a la tarjeta, por ejemplo Tarjeta de cortes." };
  if (!Number.isInteger(espacios) || espacios < ESPACIOS_MIN || espacios > ESPACIOS_MAX) return { error: `La tarjeta lleva de ${ESPACIOS_MIN} a ${ESPACIOS_MAX} espacios.` };
  if (beneficios.length === 0) return { error: "Agrega al menos un beneficio, por ejemplo Corte gratis en el último sello." };
  if (!beneficios.some((b) => b.en_sello === espacios)) return { error: `Pon un beneficio en el último sello (${espacios}); al entregarlo la tarjeta vuelve a empezar.` };
  for (const b of beneficios) {
    if (b.descripcion.length < 2 || b.descripcion.length > 80) return { error: "Cada beneficio lleva de 2 a 80 letras." };
    if (!Number.isInteger(b.en_sello) || b.en_sello < 1 || b.en_sello > espacios) return { error: `Los beneficios van del sello 1 al ${espacios}.` };
  }

  const { supabase, salon } = await contextoEncargado();
  const { data: tarjeta, error } = await supabase.from("tarjetas_lealtad").insert({ salon_id: salon.id, nombre, espacios }).select("id").single();
  if (error || !tarjeta) return { error: "No pudimos crear la tarjeta. Pide al equipo de Nura que corra la actualización 0010." };
  const { error: e2 } = await supabase.from("tarjeta_beneficios").insert(beneficios.map((b) => ({ ...b, salon_id: salon.id, tarjeta_id: tarjeta.id })));
  if (e2) {
    await supabase.from("tarjetas_lealtad").delete().eq("id", tarjeta.id);
    return { error: "No pudimos guardar los beneficios. Intenta de nuevo." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function agregarBeneficio(form: FormData) {
  const tarjetaId = String(form.get("tarjeta_id") ?? "");
  const descripcion = limpiar(form.get("descripcion"));
  const enSello = Number(form.get("en_sello"));
  if (descripcion.length < 2 || descripcion.length > 80 || !Number.isInteger(enSello)) return;
  const { supabase, salon } = await contextoEncargado();
  await supabase.from("tarjeta_beneficios").insert({ salon_id: salon.id, tarjeta_id: tarjetaId, en_sello: enSello, descripcion });
  revalidatePath("/", "layout");
}

export async function borrarBeneficio(form: FormData) {
  const id = String(form.get("id") ?? "");
  const { supabase, salon } = await contextoEncargado();
  // El último sello siempre conserva al menos un beneficio: es el que reinicia la tarjeta.
  const { data: b } = await supabase.from("tarjeta_beneficios").select("tarjeta_id, en_sello, tarjeta:tarjetas_lealtad(espacios)").eq("id", id).maybeSingle();
  const espacios = (b?.tarjeta as unknown as { espacios: number } | null)?.espacios;
  if (b && b.en_sello === espacios) {
    const { count } = await supabase.from("tarjeta_beneficios").select("id", { count: "exact", head: true }).eq("tarjeta_id", b.tarjeta_id).eq("en_sello", espacios);
    if ((count ?? 0) <= 1) return;
  }
  await supabase.from("tarjeta_beneficios").delete().eq("id", id).eq("salon_id", salon.id);
  revalidatePath("/", "layout");
}

export async function alternarTarjeta(form: FormData) {
  const id = String(form.get("id") ?? "");
  const activa = form.get("activa") === "true";
  const { supabase, salon } = await contextoEncargado();
  await supabase.from("tarjetas_lealtad").update({ activa: !activa }).eq("id", id).eq("salon_id", salon.id);
  revalidatePath("/", "layout");
}

// Solo se borra si ningún cliente tiene sellos en ella; si no, se pausa.
export async function borrarTarjeta(form: FormData) {
  const id = String(form.get("id") ?? "");
  const { supabase, salon } = await contextoEncargado();
  const { count } = await supabase.from("lealtad_clientes").select("cliente_id", { count: "exact", head: true }).eq("tarjeta_id", id);
  if ((count ?? 0) > 0) return;
  await supabase.from("tarjetas_lealtad").delete().eq("id", id).eq("salon_id", salon.id);
  revalidatePath("/", "layout");
}

// --- Desde la ficha del cliente (encargado o barbero) ---
export async function marcarSello(tarjetaId: string, clienteId: string, cambio: 1 | -1): Promise<{ error?: string }> {
  const { supabase } = await contextoBarberia();
  const { error } = await supabase.rpc("marcar_sello", { p_tarjeta: tarjetaId, p_cliente: clienteId, p_cambio: cambio });
  if (error) return { error: error.message.includes("tarjeta_pausada") ? "Esta tarjeta está pausada." : "No pudimos marcar la asistencia. Intenta de nuevo." };
  revalidatePath(`/clientes/${clienteId}`);
  return {};
}

export async function entregarBeneficio(tarjetaId: string, clienteId: string, beneficioId: string): Promise<{ error?: string }> {
  const { supabase } = await contextoBarberia();
  const { error } = await supabase.rpc("entregar_beneficio", { p_tarjeta: tarjetaId, p_cliente: clienteId, p_beneficio: beneficioId });
  if (error) {
    const m = error.message;
    return { error: m.includes("ya_entregado") ? "Ese beneficio ya se entregó." : m.includes("faltan_sellos") ? "Todavía le faltan sellos." : "No pudimos registrar la entrega. Intenta de nuevo." };
  }
  revalidatePath(`/clientes/${clienteId}`);
  return {};
}
