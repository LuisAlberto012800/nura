import type { SupabaseClient } from "@supabase/supabase-js";

// Seguidores de una barbería y de cada barbero, y a quién sigue quien mira.
// Si aún no corre la migración 0009, "disponible" es falso y no se muestra nada.
export async function seguidoresDe(supabase: SupabaseClient, salonId: string, user: { id: string } | null) {
  const [{ data, error }, { data: mios }] = await Promise.all([
    supabase.rpc("seguidores_de", { p_salon: salonId }),
    user ? supabase.from("seguimientos").select("estilista_id").eq("salon_id", salonId) : Promise.resolve({ data: [] }),
  ]);
  const totales = new Map<string, number>();
  for (const f of (data ?? []) as { estilista_id: string | null; total: number }[]) totales.set(f.estilista_id ?? "salon", f.total);
  const sigo = new Set(((mios ?? []) as { estilista_id: string | null }[]).map((f) => f.estilista_id ?? "salon"));
  return { disponible: !error, total: (clave: string) => totales.get(clave) ?? 0, sigo: (clave: string) => sigo.has(clave) };
}
