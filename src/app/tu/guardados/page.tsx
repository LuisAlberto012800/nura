import Link from "next/link";
import { redirect } from "next/navigation";
import { BarraClienta } from "@/components/BarraClienta";
import { Encabezado } from "@/components/Encabezado";
import { Espejo } from "@/components/Logo";
import { SinConfigurar } from "@/components/SinConfigurar";
import { TarjetaTrabajo } from "@/components/TarjetaTrabajo";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { sesionActual } from "@/lib/sesion";
import { medallaSalon, medallaTrabajo } from "@/lib/medallas";

export const metadata = { title: "Mis favoritos · Nura" };
export const dynamic = "force-dynamic";

type Guardado = {
  trabajo: {
    id: string;
    titulo: string | null;
    foto_despues: string;
    foto_antes: string | null;
    tipo_cabello: string;
    categoria: string;
    colonia: string;
    confirmacion: string;
    medalla_cliente: number | null;
    servicio: { nombre: string; precio: number } | null;
    estilista: { nombre: string } | null;
    salon: { nombre: string; whatsapp: string | null; local_verificado_en: string | null; identidad_verificada_en: string | null } | null;
  } | null;
};

const ALTOS = [220, 180, 250, 200, 170, 230];

export default async function Guardados() {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const { supabase, user } = await sesionActual();
  if (!user) redirect("/entrar?volver=%2Ftu%2Fguardados");

  const { data } = await supabase
    .from("guardados")
    .select(
      "trabajo:trabajos(id, titulo, foto_despues, foto_antes, tipo_cabello, categoria, colonia, confirmacion, medalla_cliente, servicio:servicios(nombre, precio), estilista:estilistas(nombre), salon:salones(nombre, whatsapp, local_verificado_en, identidad_verificada_en))",
    )
    .order("creado_en", { ascending: false })
    .limit(120);
  // Si un trabajo dejó de estar publicado, ya no aparece.
  const trabajos = ((data ?? []) as unknown as Guardado[]).map((g) => g.trabajo).filter((t): t is NonNullable<Guardado["trabajo"]> => !!t);
  const columnas: (typeof trabajos)[] = [[], []];
  trabajos.forEach((t, i) => columnas[i % 2].push(t));

  return (
    <main className="pantalla">
      <div className="contenido">
        <Encabezado titulo="Mis favoritos" volver="/tu" />
        {trabajos.length === 0 ? (
          <div className="tarjeta vacio">
            <Espejo tamano={44} />
            <strong>Todavía no tienes favoritos.</strong>
            <p>Toca la estrella en un trabajo que te guste para encontrarlo aquí después.</p>
            <Link href="/inicio" className="btn">
              Ver trabajos
            </Link>
          </div>
        ) : (
          <div className="feed">
            {columnas.map((col, c) => (
              <div key={c} className="feed-col">
                {col.map((t, i) => (
                  <TarjetaTrabajo
                    key={t.id}
                    alto={ALTOS[(i * 2 + c) % ALTOS.length]}
                    t={{ ...t, salonNombre: t.salon?.nombre, nivel: t.salon ? medallaTrabajo(medallaSalon(t.salon), t.medalla_cliente, t.confirmacion) : 0 }}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
      <BarraClienta activa="tu" />
    </main>
  );
}
