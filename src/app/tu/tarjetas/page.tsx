import Link from "next/link";
import { redirect } from "next/navigation";
import { BarraClienta } from "@/components/BarraClienta";
import { Encabezado } from "@/components/Encabezado";
import { Icono } from "@/components/Iconos";
import { SinConfigurar } from "@/components/SinConfigurar";
import { TarjetaSellos } from "@/components/TarjetaSellos";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { sesionActual } from "@/lib/sesion";
import { porSello, type Beneficio } from "@/lib/lealtad";

export const metadata = { title: "Mis tarjetas · Nura" };
export const dynamic = "force-dynamic";

type MiTarjeta = { salon: string; slug: string; tarjeta: string; espacios: number; sellos: number; beneficios: Beneficio[] };

export default async function MisTarjetas() {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const { supabase, user } = await sesionActual();
  if (!user) redirect("/entrar?volver=%2Ftu%2Ftarjetas");

  const { data } = await supabase.rpc("mis_tarjetas");
  const tarjetas = (data ?? []) as MiTarjeta[];

  return (
    <main className="pantalla">
      <div className="contenido">
        <Encabezado titulo="Mis tarjetas" volver="/tu" />
        {tarjetas.length === 0 ? (
          <div className="tarjeta vacio">
            <Icono nombre="regalo" tamano={40} />
            <strong>Todavía no tienes sellos.</strong>
            <p>Cuando reserves con tu cuenta en una barbería con tarjeta de lealtad, aquí verás cuántas visitas llevas y qué te falta para tu beneficio.</p>
            <Link href="/inicio" className="btn">
              Ver trabajos
            </Link>
          </div>
        ) : (
          tarjetas.map((t) => {
            const siguiente = [...porSello(t.beneficios)].find(([n]) => n > t.sellos);
            const faltan = siguiente ? siguiente[0] - t.sellos : 0;
            return (
              <Link key={`${t.slug}-${t.tarjeta}`} href={`/b/${t.slug}`} className="tarjeta-lealtad" style={{ color: "inherit", textDecoration: "none" }}>
                <div className="tarjeta-lealtad-cabeza">
                  <div>
                    <strong>{t.salon}</strong>
                    <span className="meta">
                      {t.tarjeta} · {t.sellos} de {t.espacios} sellos
                    </span>
                  </div>
                  <Icono nombre="siguiente" tamano={16} />
                </div>
                <TarjetaSellos espacios={t.espacios} sellos={t.sellos} beneficios={t.beneficios} chica />
                {siguiente ? (
                  <p className="meta" style={{ margin: 0 }}>
                    <b style={{ color: "var(--tinta-900)" }}>{faltan === 1 ? "Te falta 1 visita" : `Te faltan ${faltan} visitas`}</b> para {siguiente[1].map((b) => b.descripcion.toLowerCase()).join(" o ")}.
                  </p>
                ) : (
                  <p className="meta" style={{ margin: 0 }}>
                    <b style={{ color: "var(--accion-700)" }}>Ya ganaste tu beneficio.</b> Pídelo en tu próxima visita.
                  </p>
                )}
              </Link>
            );
          })
        )}
      </div>
      <BarraClienta activa="tu" />
    </main>
  );
}
