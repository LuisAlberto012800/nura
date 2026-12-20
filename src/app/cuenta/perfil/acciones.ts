"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { contextoBarberia } from "@/lib/sesion";
import { borrarFoto } from "@/lib/fotos";

export type EstadoPerfil = { error?: string; ok?: boolean };

// El barbero cambia su nombre, especialidades y su "Acerca de mí". Su horario no.
export async function guardarMiPerfil(_: EstadoPerfil, form: FormData): Promise<EstadoPerfil> {
  const nombre = String(form.get("nombre") ?? "").trim();
  const especialidades = String(form.get("especialidades") ?? "").split(",").map((e) => e.trim()).filter(Boolean).slice(0, 6);
  const acerca = String(form.get("acerca") ?? "").trim();
  if (nombre.length < 2) return { error: "Escribe tu nombre." };
  if (acerca.length > 600) return { error: "Acerca de mí lleva hasta 600 letras." };
  const { supabase, user, salon } = await contextoBarberia();
  const { error } = await supabase.rpc("actualizar_mi_perfil", { p_salon: salon.id, p_nombre: nombre, p_especialidades: especialidades, p_acerca: acerca });
  if (error) {
    // Antes de la actualización 0011 la función todavía pide los años: guardamos lo demás y avisamos.
    const { data: yo } = await supabase.from("estilistas").select("anios_oficio").eq("salon_id", salon.id).eq("usuario_id", user.id).maybeSingle();
    const { error: e2 } = await supabase.rpc("actualizar_mi_perfil", { p_salon: salon.id, p_nombre: nombre, p_especialidades: especialidades, p_anios: yo?.anios_oficio ?? null });
    if (e2) return { error: "No pudimos guardar. Intenta de nuevo." };
    revalidatePath("/", "layout");
    return { error: "Guardamos tu nombre y especialidades. Acerca de mí se activa cuando el equipo de Nura corra la actualización 0011." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function salirDeBarberia() {
  const { supabase, salon } = await contextoBarberia();
  await supabase.rpc("salir_de_barberia", { p_salon: salon.id });
  revalidatePath("/", "layout");
  redirect("/unirme");
}

// Foto de perfil del barbero. La anterior se borra para cuidar el espacio.
export async function guardarMiFoto(url: string | null): Promise<{ error?: string }> {
  const { supabase, user, salon } = await contextoBarberia();
  const { data: yo } = await supabase.from("estilistas").select("foto_url").eq("salon_id", salon.id).eq("usuario_id", user.id).maybeSingle();
  const { error } = await supabase.rpc("actualizar_mi_foto", { p_salon: salon.id, p_url: url });
  if (error) return { error: "No pudimos guardar tu foto. Intenta de nuevo." };
  if (yo?.foto_url && yo.foto_url !== url) await borrarFoto(supabase, salon.id, yo.foto_url);
  revalidatePath("/", "layout");
  return {};
}

// La barbería le propuso una foto: la acepta (pasa a ser su foto) o no.
// La foto que deja de usarse se borra para cuidar el espacio.
export async function responderFoto(form: FormData) {
  const aceptar = form.get("respuesta") === "aceptar";
  const { supabase, salon } = await contextoBarberia();
  const { data: sobra } = await supabase.rpc("responder_foto", { p_salon: salon.id, p_aceptar: aceptar });
  if (typeof sobra === "string") await borrarFoto(supabase, salon.id, sobra);
  revalidatePath("/", "layout");
}
