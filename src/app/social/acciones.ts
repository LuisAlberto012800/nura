"use server";

import { revalidatePath } from "next/cache";
import { crearClienteServidor } from "@/lib/supabase/server";
import { limpiarVolver } from "@/lib/volver";

export type Resultado = { entrar?: string; error?: string };

const aEntrar = (volver: string) => `/entrar?volver=${encodeURIComponent(limpiarVolver(volver) ?? "/inicio")}`;

// Seguir o dejar de seguir a una barbería (sin estilista) o a un barbero.
export async function alternarSeguir(salonId: string, estilistaId: string | null, seguir: boolean, volver: string): Promise<Resultado> {
  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { entrar: aEntrar(volver) };
  if (seguir) {
    const { error } = await supabase.from("seguimientos").insert({ salon_id: salonId, estilista_id: estilistaId });
    if (error && error.code !== "23505")
      return {
        error:
          error.code === "42501"
            ? "No puedes seguir a tu propia barbería."
            : error.code === "42P01" || error.code === "PGRST205"
              ? "Seguir se activa cuando el equipo de Nura corra la actualización 0009."
              : "No pudimos seguir. Intenta de nuevo.",
      };
  } else {
    let borrar = supabase.from("seguimientos").delete().eq("usuario_id", user.id).eq("salon_id", salonId);
    borrar = estilistaId ? borrar.eq("estilista_id", estilistaId) : borrar.is("estilista_id", null);
    const { error } = await borrar;
    if (error) return { error: "No pudimos dejar de seguir. Intenta de nuevo." };
  }
  revalidatePath("/tu/seguidos");
  return {};
}

// Guardar o quitar un trabajo de "Mis guardados".
export async function alternarGuardado(trabajoId: string, salonId: string, guardar: boolean, volver: string): Promise<Resultado> {
  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { entrar: aEntrar(volver) };
  const { error } = guardar
    ? await supabase.from("guardados").insert({ trabajo_id: trabajoId, salon_id: salonId })
    : await supabase.from("guardados").delete().eq("usuario_id", user.id).eq("trabajo_id", trabajoId);
  if (error && error.code !== "23505") return { error: "No pudimos guardar. Intenta de nuevo." };
  revalidatePath("/tu/guardados");
  return {};
}
