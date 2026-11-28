import Link from "next/link";
import { redirect } from "next/navigation";
import { BarraClienta } from "@/components/BarraClienta";
import { Espejo } from "@/components/Logo";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { sesionActual } from "@/lib/sesion";

export const metadata = { title: "Reservas · Nura" };
export const dynamic = "force-dynamic";

export default async function Citas() {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const { user } = await sesionActual();
  if (!user) redirect("/");

  return (
    <main className="pantalla">
      <div className="contenido">
        <h1 className="titulo">Reservas</h1>
        <div className="tarjeta vacio">
          <Espejo tamano={44} />
          <strong>Aún no tienes reservas.</strong>
          <p>Cuando reserves un trabajo, aquí verás la fecha, la dirección y podrás volver a reservar en un toque.</p>
          <Link href="/inicio" className="btn">
            Ver trabajos cerca
          </Link>
        </div>
      </div>
      <BarraClienta activa="citas" />
    </main>
  );
}
