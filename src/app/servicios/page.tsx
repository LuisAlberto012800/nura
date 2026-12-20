import Link from "next/link";
import { redirect } from "next/navigation";
import { BarraBarberia } from "@/components/BarraBarberia";
import { Icono } from "@/components/Iconos";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { contextoEncargado } from "@/lib/sesion";
import { duracionTexto, pesos } from "@/lib/formato";
import { cambiarVisible, eliminarServicio } from "./acciones";
import { FilaAcciones } from "@/components/FilaAcciones";
import { FormularioServicio } from "./FormularioServicio";

export const metadata = { title: "Servicios y precios · Nura" };
export const dynamic = "force-dynamic";

type Servicio = { id: string; nombre: string; duracion_min: number; precio: number; activo: boolean };

export default async function Servicios() {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const { supabase, salon } = await contextoEncargado();

  const { data } = await supabase
    .from("servicios")
    .select("id, nombre, duracion_min, precio, activo")
    .eq("salon_id", salon.id)
    .order("orden")
    .order("creado_en");
  const servicios = (data ?? []) as Servicio[];

  return (
    <main className="pantalla">
      <div className="contenido">
        <Link href="/cuenta" className="volver">
          <Icono nombre="atras" tamano={18} />
          Cuenta
        </Link>
        <div>
          <h1 className="titulo">Servicios y precios</h1>
          <p className="subtitulo">Lo que ven tus clientas en tu página, con su precio y duración.</p>
        </div>

        {servicios.length > 0 ? (
          <>
          <p className="meta" style={{ margin: 0 }}>Desliza un servicio a la derecha o déjalo apretado para modificarlo o eliminarlo.</p>
          <ul className="lista-servicios">
            {servicios.map((s) => (
              <li key={s.id} className={`con-atajos${s.activo ? "" : " oculto"}`}>
                <FilaAcciones
                  nombre={s.nombre}
                  editar={`/servicios/${s.id}`}
                  eliminar={{
                    titulo: `¿Eliminar ${s.nombre}?`,
                    texto: "Deja de salir en tu página y ya no se puede reservar. Las citas y trabajos que ya lo usan se quedan, sin el nombre del servicio. Si solo quieres esconderlo un tiempo, usa el interruptor.",
                    boton: "Sí, eliminar servicio",
                    cargando: `Eliminando ${s.nombre}…`,
                    accion: eliminarServicio,
                    campos: { id: s.id },
                  }}
                >
                <div className="fila-servicio">
                <Link href={`/servicios/${s.id}`} className="servicio-info" draggable={false}>
                  <strong>{s.nombre}</strong>
                  <span className="meta">
                    {duracionTexto(s.duracion_min)}
                    {s.activo ? "" : " · oculto en tu página"}
                  </span>
                </Link>
                <span className="precio">{pesos(s.precio)}</span>
                <form action={cambiarVisible}>
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="activo" value={String(s.activo)} />
                  <button
                    type="submit"
                    className={`interruptor${s.activo ? " encendido" : ""}`}
                    role="switch"
                    aria-checked={s.activo}
                    aria-label={`${s.activo ? "Ocultar" : "Mostrar"} ${s.nombre} en tu página`}
                  />
                </form>
                </div>
                </FilaAcciones>
              </li>
            ))}
          </ul>
          </>
        ) : (
          <p className="aviso aviso-neutro">Todavía no tienes servicios. Agrega el primero abajo: con uno basta para empezar.</p>
        )}

        <section className="tarjeta" aria-labelledby="nuevo">
          <h2 id="nuevo" className="etiqueta">Agregar servicio</h2>
          <FormularioServicio />
        </section>
      </div>
      <BarraBarberia activa="servicios" />
    </main>
  );
}
