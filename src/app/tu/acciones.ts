"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { CABELLOS } from "@/lib/formato";
import { limpiarTelefono } from "@/lib/salon";
import { SUPABASE_URL } from "@/lib/supabase/config";

export type EstadoCabello = { ok?: boolean; error?: string };

// Guarda uno o varios tipos de cabello: el inicio muestra esos trabajos primero.
export async function guardarCabellos(_: EstadoCabello, form: FormData): Promise<EstadoCabello> {
  const validos = CABELLOS.map((c) => c.valor as string);
  const cabellos = form
    .getAll("cabello")
    .map(String)
    .filter((c, i, a) => validos.includes(c) && a.indexOf(c) === i);
  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.updateUser({ data: { cabellos, cabello: cabellos[0] ?? null } });
  if (error) return { error: "No pudimos guardar. Intenta de nuevo." };
  // Renueva la sesión para que Descubrir use al momento el cabello nuevo.
  await supabase.auth.refreshSession();
  revalidatePath("/tu", "layout");
  revalidatePath("/inicio");
  return { ok: true };
}

export async function salir() {
  const supabase = await crearClienteServidor();
  await supabase.auth.signOut();
  redirect("/");
}

// ---------- Foto personal ----------------------------------------------
// Vive en la carpeta perfiles/<id de la cuenta> y se guarda en la cuenta.
// Si un barbero acepta entrar a una barbería, es su foto inicial ahí.
export async function guardarFotoPersonal(url: string | null): Promise<{ error?: string }> {
  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Tu sesión terminó. Vuelve a entrar." };
  const carpeta = `${SUPABASE_URL}/storage/v1/object/public/trabajos/perfiles/${user.id}/`;
  if (url && !url.startsWith(carpeta)) return { error: "No pudimos guardar tu foto. Intenta de nuevo." };
  const anterior = user.user_metadata?.foto as string | undefined;
  const { error } = await supabase.auth.updateUser({ data: { foto: url } });
  if (error) return { error: "No pudimos guardar tu foto. Intenta de nuevo." };
  // La anterior se borra para cuidar el espacio (solo si es de su carpeta).
  if (anterior && anterior !== url && anterior.startsWith(carpeta)) {
    await supabase.storage.from("trabajos").remove([anterior.slice(`${SUPABASE_URL}/storage/v1/object/public/trabajos/`.length)]);
  }
  await supabase.auth.refreshSession();
  revalidatePath("/tu", "layout");
  return {};
}

// ---------- Celular -----------------------------------------------------
// Con este número su barbería lo encuentra para invitarlo al equipo.
export type EstadoCelular = { ok?: boolean; error?: string };

export async function guardarCelular(_: EstadoCelular, form: FormData): Promise<EstadoCelular> {
  const texto = String(form.get("celular") ?? "").trim();
  const telefono = texto ? limpiarTelefono(texto) : null;
  if (texto && !telefono) return { error: "Escribe los 10 dígitos de tu celular." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.updateUser({ data: { telefono } });
  if (error) return { error: "No pudimos guardar tu celular. Intenta de nuevo." };
  await supabase.auth.refreshSession();
  revalidatePath("/tu", "layout");
  revalidatePath("/unirme");
  return { ok: true };
}

// ---------- Invitación de una barbería ----------------------------------
export type EstadoInvitacion = { error?: string };

export async function responderInvitacion(_: EstadoInvitacion, form: FormData): Promise<EstadoInvitacion> {
  const id = String(form.get("invitacion") ?? "");
  const aceptar = form.get("respuesta") === "aceptar";
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("responder_invitacion", { p_solicitud: id, p_aceptar: aceptar });
  if (error) {
    if (error.message.includes("en_otra_barberia")) return { error: "Ya estás en el equipo de otra barbería. Sal de esa primero desde Mi perfil." };
    if (error.message.includes("invitacion_no_encontrada")) return { error: "Esta invitación ya no está disponible. Pide a la barbería que te invite de nuevo." };
    return { error: "No pudimos responder. Intenta de nuevo en un momento." };
  }
  revalidatePath("/", "layout");
  if (aceptar) redirect("/agenda?bienvenida=1");
  return {};
}
