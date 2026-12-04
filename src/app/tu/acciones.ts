"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { CABELLOS } from "@/lib/formato";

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
