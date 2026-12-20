"use server";

import { revalidatePath } from "next/cache";
import { sesionActual } from "@/lib/sesion";

export type EstadoCancelar = { error?: string; ok?: boolean };

const ERRORES: Record<string, string> = {
  ya_empezo: "Esta cita ya empezó. Si no vas a llegar, escríbele a la barbería.",
  ya_no_se_puede: "Esta cita ya no se puede cancelar.",
  cita_no_encontrada: "No encontramos esta cita en tu cuenta.",
  sin_sesion: "Tu sesión terminó. Vuelve a entrar.",
};

// El cliente cancela su propia cita (migración 0016). El horario queda libre.
export async function cancelarMiCita(_: EstadoCancelar, form: FormData): Promise<EstadoCancelar> {
  const id = String(form.get("cita") ?? "");
  const { supabase, user } = await sesionActual();
  if (!user) return { error: ERRORES.sin_sesion };
  const { error } = await supabase.rpc("cancelar_mi_cita", { p_cita: id });
  if (error) {
    const clave = Object.keys(ERRORES).find((k) => error.message.includes(k));
    return { error: clave ? ERRORES[clave] : "No pudimos cancelar. Revisa que la actualización 0016 esté corrida e intenta de nuevo." };
  }
  revalidatePath("/citas");
  revalidatePath("/tu");
  return { ok: true };
}
