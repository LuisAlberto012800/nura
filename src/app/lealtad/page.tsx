import { BarraBarberia } from "@/components/BarraBarberia";
import { Encabezado } from "@/components/Encabezado";
import { SinConfigurar } from "@/components/SinConfigurar";
import { TarjetaSellos } from "@/components/TarjetaSellos";
import { Icono } from "@/components/Iconos";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { contextoEncargado } from "@/lib/sesion";
import { PestanasPromociones } from "@/components/PestanasPromociones";
import type { Beneficio, Tarjeta } from "@/lib/lealtad";
import { agregarBeneficio, alternarTarjeta, borrarBeneficio, borrarTarjeta } from "./acciones";
import { FormularioTarjeta } from "./FormularioTarjeta";

export const metadata = { title: "Tarjeta de lealtad · Nura" };
export const dynamic = "force-dynamic";

export default async function Lealtad() {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const { supabase, salon } = await contextoEncargado();
  const { data: dTarjetas, error } = await supabase.from("tarjetas_lealtad").select("id, nombre, espacios, activa").eq("salon_id", salon.id).order("creado_en");

  if (error) {
    return (
      <main className="pantalla">
        <div className="contenido">
          <Encabezado titulo="Tarjeta de lealtad" volver="/hoy" />
          <PestanasPromociones activa="lealtad" />
          <p className="aviso" role="status">Esta función se activa cuando el equipo de Nura corre la actualización 0010.</p>
        </div>
        <BarraBarberia activa="promociones" />
      </main>
    );
  }

  const ids = (dTarjetas ?? []).map((t) => t.id);
  const [{ data: dBen }, { data: dClientes }] = ids.length
    ? await Promise.all([
        supabase.from("tarjeta_beneficios").select("id, tarjeta_id, en_sello, descripcion").in("tarjeta_id", ids).order("en_sello").order("creado_en"),
        supabase.from("lealtad_clientes").select("tarjeta_id, sellos").in("tarjeta_id", ids),
      ])
    : [{ data: [] }, { data: [] }];
  const tarjetas: (Tarjeta & { clientes: number })[] = (dTarjetas ?? []).map((t) => ({
    ...t,
    beneficios: ((dBen ?? []) as (Beneficio & { tarjeta_id: string })[]).filter((b) => b.tarjeta_id === t.id),
    clientes: ((dClientes ?? []) as { tarjeta_id: string }[]).filter((c) => c.tarjeta_id === t.id).length,
  }));

  return (
    <main className="pantalla">
      <div className="contenido">
        <Encabezado titulo="Tarjeta de lealtad" volver="/hoy" />
        <PestanasPromociones activa="lealtad" />
        <p className="subtitulo" style={{ margin: 0 }}>Un sello por cada asistencia. Al llegar al sello con regalo, el cliente recibe su beneficio. Marca los sellos desde la ficha de cada cliente.</p>

        {tarjetas.map((t) => (
          <section key={t.id} className={`tarjeta-lealtad${t.activa ? "" : " pausada"}`} aria-label={t.nombre}>
            <div className="tarjeta-lealtad-cabeza">
              <div>
                <strong>{t.nombre}</strong>
                <span className="meta">
                  {t.espacios} sellos · {t.clientes} {t.clientes === 1 ? "cliente" : "clientes"}
                  {t.activa ? "" : " · pausada"}
                </span>
              </div>
              <form action={alternarTarjeta}>
                <input type="hidden" name="id" value={t.id} />
                <input type="hidden" name="activa" value={String(t.activa)} />
                <button type="submit" className={`interruptor${t.activa ? " encendido" : ""}`} role="switch" aria-checked={t.activa} aria-label={t.activa ? `Pausar ${t.nombre}` : `Activar ${t.nombre}`} />
              </form>
            </div>

            <TarjetaSellos espacios={t.espacios} beneficios={t.beneficios} />

            <ul className="lista-beneficios">
              {t.beneficios.map((b) => (
                <li key={b.id}>
                  <b>Sello {b.en_sello}</b>
                  <span>{b.descripcion}</span>
                  {(b.en_sello !== t.espacios || t.beneficios.filter((x) => x.en_sello === t.espacios).length > 1) && (
                    <form action={borrarBeneficio}>
                      <input type="hidden" name="id" value={b.id} />
                      <button type="submit" className="boton-redondo" aria-label={`Quitar ${b.descripcion}`} style={{ width: 36, height: 36 }}>
                        <Icono nombre="cerrar" tamano={16} />
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>

            <details>
              <summary className="btn-texto" style={{ display: "inline-flex", alignItems: "center", cursor: "pointer", listStyle: "none" }}>+ Agregar beneficio</summary>
              <form action={agregarBeneficio} className="fila-beneficio" style={{ marginTop: 8 }}>
                <input type="hidden" name="tarjeta_id" value={t.id} />
                <label className="campo">
                  <span style={{ fontSize: 12 }}>En el sello</span>
                  <select name="en_sello" defaultValue={t.espacios}>
                    {Array.from({ length: t.espacios }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="campo">
                  <span style={{ fontSize: 12 }}>Beneficio</span>
                  <input name="descripcion" placeholder="Lavado gratis" minLength={2} maxLength={80} required />
                </label>
                <button type="submit" className="boton-redondo" aria-label="Guardar beneficio">
                  <Icono nombre="check" tamano={18} />
                </button>
              </form>
            </details>

            {t.clientes === 0 && (
              <form action={borrarTarjeta}>
                <input type="hidden" name="id" value={t.id} />
                <button type="submit" className="btn-texto" style={{ color: "var(--peligro-500)", fontSize: 13 }}>
                  Borrar tarjeta
                </button>
              </form>
            )}
          </section>
        ))}

        <section className="tarjeta" aria-labelledby="nueva-tarjeta">
          <h2 id="nueva-tarjeta" className="etiqueta">{tarjetas.length ? "Otra tarjeta" : "Crea tu tarjeta"}</h2>
          <FormularioTarjeta />
        </section>
      </div>
      <BarraBarberia activa="promociones" />
    </main>
  );
}
