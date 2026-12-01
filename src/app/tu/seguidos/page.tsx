import Link from "next/link";
import { redirect } from "next/navigation";
import { BarraClienta } from "@/components/BarraClienta";
import { Encabezado } from "@/components/Encabezado";
import { Icono } from "@/components/Iconos";
import { Espejo } from "@/components/Logo";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { sesionActual } from "@/lib/sesion";

export const metadata = { title: "Mis seguidos · Nura" };
export const dynamic = "force-dynamic";

type Seguido = {
  id: string;
  salon_id: string;
  estilista_id: string | null;
  salon: { nombre: string; slug: string; colonia: string; portada_url: string | null } | null;
  estilista: { nombre: string; foto_url: string | null; activo: boolean } | null;
};

export default async function Seguidos() {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const { supabase, user } = await sesionActual();
  if (!user) redirect("/entrar?volver=%2Ftu%2Fseguidos");

  const { data } = await supabase
    .from("seguimientos")
    .select("id, salon_id, estilista_id, salon:salones(nombre, slug, colonia, portada_url), estilista:estilistas(nombre, foto_url, activo)")
    .order("creado_en", { ascending: false })
    .limit(200);
  // Solo lo que sigue publicado (una barbería oculta o un barbero que se fue no aparece).
  const seguidos = ((data ?? []) as unknown as Seguido[]).filter((s) => s.salon && (!s.estilista_id || s.estilista));
  const barberias = seguidos.filter((s) => !s.estilista_id);
  const barberos = seguidos.filter((s) => s.estilista_id);

  const fila = (s: Seguido) => {
    const esBarbero = !!s.estilista_id && !!s.estilista;
    const nombre = esBarbero ? s.estilista!.nombre : s.salon!.nombre;
    const foto = esBarbero ? s.estilista!.foto_url : s.salon!.portada_url;
    const href = esBarbero ? `/b/${s.salon!.slug}/e/${s.estilista_id}` : `/b/${s.salon!.slug}`;
    return (
      <li key={s.id} className="seguido">
        <Link href={href} className="seguido-enlace">
          {foto ? (
            <span className={`avatar-foto${esBarbero ? "" : " cuadrada"}`} style={{ width: 52, height: 52 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto} alt="" />
            </span>
          ) : (
            <span className={`avatar avatar-sm${esBarbero ? "" : " cuadrada"}`} style={{ width: 52, height: 52 }}>
              {esBarbero ? nombre.charAt(0).toUpperCase() : <Espejo tamano={24} />}
            </span>
          )}
          <span style={{ flex: 1, minWidth: 0 }}>
            <strong>{nombre}</strong>
            <span className="meta">{esBarbero ? `${s.salon!.nombre} · ${s.salon!.colonia}` : s.salon!.colonia}</span>
          </span>
          <Icono nombre="siguiente" tamano={16} />
        </Link>
      </li>
    );
  };

  return (
    <main className="pantalla">
      <div className="contenido">
        <Encabezado titulo="Mis seguidos" volver="/tu" />
        {seguidos.length === 0 ? (
          <div className="tarjeta vacio">
            <Espejo tamano={44} />
            <strong>Todavía no sigues a nadie.</strong>
            <p>En la página de una barbería o de un barbero toca Seguir para tenerlos a la mano.</p>
            <Link href="/inicio" className="btn">
              Ver trabajos
            </Link>
          </div>
        ) : (
          <>
            {barberias.length > 0 && (
              <section aria-labelledby="barberias" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <h2 id="barberias" className="etiqueta">Barberías · {barberias.length}</h2>
                <ul className="lista-seguidos">{barberias.map(fila)}</ul>
              </section>
            )}
            {barberos.length > 0 && (
              <section aria-labelledby="barberos" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <h2 id="barberos" className="etiqueta">Barberos · {barberos.length}</h2>
                <ul className="lista-seguidos">{barberos.map(fila)}</ul>
              </section>
            )}
          </>
        )}
      </div>
      <BarraClienta activa="tu" />
    </main>
  );
}
