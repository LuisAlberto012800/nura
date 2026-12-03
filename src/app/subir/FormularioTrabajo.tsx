"use client";

import { useRef, useState, useTransition, useActionState } from "react";
import { Icono } from "@/components/Iconos";
import { CABELLOS, duracionTexto, pesos } from "@/lib/formato";
import { reducirFoto } from "@/lib/imagen";
import { crearClienteNavegador } from "@/lib/supabase/navegador";
import { SUPABASE_URL } from "@/lib/supabase/config";
import { crearTrabajo, type EstadoTrabajo } from "./acciones";

type Servicio = { id: string; nombre: string; duracion_min: number; precio: number };
type Opcion = { id: string; nombre: string };
export type CitaReciente = {
  id: string;
  etiqueta: string;
  servicio_id: string | null;
  estilista_id: string;
  cliente_nombre: string | null;
  cliente_cabello: string | null;
};

type Foto = { archivo: File; vista: string };

export function FormularioTrabajo({
  salonId,
  colonia: coloniaSalon,
  servicios,
  equipo,
  citas,
  citaInicial,
  estilistaPropio,
}: {
  salonId: string;
  colonia: string;
  servicios: Servicio[];
  equipo: Opcion[];
  citas: CitaReciente[];
  citaInicial?: string;
  estilistaPropio?: string;
}) {
  const [estado, despachar, pendiente] = useActionState<EstadoTrabajo, FormData>(crearTrabajo, {});
  const [enTransicion, iniciar] = useTransition();
  const inicial = citas.find((c) => c.id === citaInicial);

  // Una o dos fotos. La primera es el resultado; la segunda puede ser otro
  // ángulo o, si lo marcan, el antes.
  const [despues, setDespues] = useState<Foto | null>(null);
  const [segunda, setSegunda] = useState<Foto | null>(null);
  const [esAntes, setEsAntes] = useState(false);
  const [citaId, setCitaId] = useState(inicial?.id ?? "");
  const [servicioId, setServicioId] = useState(inicial?.servicio_id ?? servicios[0]?.id ?? "");
  const [estilistaId, setEstilistaId] = useState(inicial?.estilista_id ?? estilistaPropio ?? equipo[0]?.id ?? "");
  const [cabello, setCabello] = useState(inicial?.cliente_cabello ?? "");
  const [colonia, setColonia] = useState(coloniaSalon);
  const [cara, setCara] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const entradaDespues = useRef<HTMLInputElement>(null);
  const entradaSegunda = useRef<HTMLInputElement>(null);

  const servicio = servicios.find((s) => s.id === servicioId);
  const cita = citas.find((c) => c.id === citaId);

  const elegirCita = (id: string) => {
    setCitaId(id);
    const c = citas.find((x) => x.id === id);
    if (!c) return;
    if (c.servicio_id && servicios.some((s) => s.id === c.servicio_id)) setServicioId(c.servicio_id);
    setEstilistaId(c.estilista_id);
    if (c.cliente_cabello) setCabello(c.cliente_cabello);
  };

  const aFoto = (archivo: File): Foto => ({ archivo, vista: URL.createObjectURL(archivo) });
  // En la primera se pueden elegir dos de una vez; más de dos no se toman.
  const tomarPrincipal = (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivos = [...(e.target.files ?? [])].slice(0, 2);
    e.target.value = "";
    if (!archivos[0]) return;
    setDespues(aFoto(archivos[0]));
    if (archivos[1]) setSegunda(aFoto(archivos[1]));
  };
  const tomarSegunda = (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (archivo) setSegunda(aFoto(archivo));
  };
  const quitarPrincipal = () => {
    // Si se quita la principal, la segunda pasa a ser la principal.
    setDespues(segunda);
    setSegunda(null);
    setEsAntes(false);
  };

  const subir = async (foto: Foto) => {
    const supabase = crearClienteNavegador();
    const cuerpo = await reducirFoto(foto.archivo);
    const ruta = `${salonId}/${crypto.randomUUID()}.jpg`;
    const { error } = await supabase.storage.from("trabajos").upload(ruta, cuerpo, { contentType: "image/jpeg", cacheControl: "31536000" });
    if (error) throw error;
    return `${SUPABASE_URL}/storage/v1/object/public/trabajos/${ruta}`;
  };

  const faltante = !despues ? "Falta la foto del trabajo" : !servicio ? "Falta el servicio" : !cabello ? "Falta el tipo de cabello" : colonia.trim().length < 2 ? "Falta la colonia" : null;

  const enviar = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (faltante || !despues) return;
    setErrorLocal(null);
    setSubiendo(true);
    try {
      const datos = new FormData(e.currentTarget);
      datos.set("foto_despues", await subir(despues));
      if (segunda) datos.set(esAntes ? "foto_antes" : "foto_extra", await subir(segunda));
      iniciar(() => despachar(datos));
    } catch {
      setErrorLocal("No se pudo subir la foto. Revisa tu internet e intenta de nuevo.");
    } finally {
      setSubiendo(false);
    }
  };

  const ocupado = subiendo || pendiente || enTransicion;
  const error = errorLocal ?? estado.error;

  return (
    <form onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <input type="hidden" name="cita_id" value={citaId} />
      <input type="hidden" name="servicio_id" value={servicioId} />
      <input type="hidden" name="estilista_id" value={estilistaId} />
      <input type="hidden" name="tipo_cabello" value={cabello} />
      <input type="hidden" name="muestra_cara" value={cara ? "si" : "no"} />

      <section className="fotos-dos-bloque" aria-label="Fotos del trabajo">
        <div className="fotos-dos">
          <div className={`foto-subir principal requerida${despues ? " con-foto" : ""}`}>
            <button type="button" className="foto-subir-toque" onClick={() => entradaDespues.current?.click()} aria-label={despues ? "Cambiar la foto principal" : "Agregar fotos"}>
              {despues ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={despues.vista} alt="Foto principal del trabajo" />
              ) : (
                <>
                  <Icono nombre="camara" tamano={26} />
                  <strong>Foto del trabajo</strong>
                  <small>toca para tomarla</small>
                </>
              )}
            </button>
            {despues && segunda && esAntes && <span className="etiqueta-foto despues">Después</span>}
            {despues && (
              <button type="button" className="quitar-foto" aria-label="Quitar esta foto" onClick={quitarPrincipal}>
                <Icono nombre="cerrar" tamano={14} grosor={2.6} />
              </button>
            )}
          </div>
          <div className={`foto-subir principal${segunda ? " con-foto" : ""}`}>
            <button
              type="button"
              className="foto-subir-toque"
              onClick={() => (despues ? entradaSegunda : entradaDespues).current?.click()}
              aria-label={segunda ? "Cambiar la segunda foto" : "Agregar otra foto"}
            >
              {segunda ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={segunda.vista} alt={esAntes ? "Foto de antes" : "Otra foto del trabajo"} />
              ) : (
                <>
                  <Icono nombre="mas" tamano={22} />
                  <strong>Otra foto</strong>
                  <small>opcional</small>
                </>
              )}
            </button>
            {segunda && esAntes && <span className="etiqueta-foto">Antes</span>}
            {segunda && (
              <button
                type="button"
                className="quitar-foto"
                aria-label="Quitar esta foto"
                onClick={() => {
                  setSegunda(null);
                  setEsAntes(false);
                }}
              >
                <Icono nombre="cerrar" tamano={14} grosor={2.6} />
              </button>
            )}
          </div>
        </div>
        <input ref={entradaDespues} type="file" accept="image/*" multiple hidden onChange={tomarPrincipal} />
        <input ref={entradaSegunda} type="file" accept="image/*" hidden onChange={tomarSegunda} />
        {segunda ? (
          <label className="fila-separada interruptor-fila">
            <span>
              <strong>La segunda es el antes</strong>
              <small>Actívalo solo si es una foto de cómo llegó.</small>
            </span>
            <input type="checkbox" className="interruptor-check" checked={esAntes} onChange={(e) => setEsAntes(e.target.checked)} />
          </label>
        ) : (
          <p className="meta" style={{ margin: 0, fontSize: 12 }}>Hasta 2 fotos. No hace falta un antes y un después.</p>
        )}
      </section>

      {citas.length > 0 && (
        <section className="tarjeta" aria-labelledby="de-que-cita">
          <h2 id="de-que-cita" className="etiqueta">¿De qué cita?</h2>
          <div className="lista-opciones">
            {citas.map((c) => (
              <button key={c.id} type="button" className={`opcion-fila${citaId === c.id ? " activo" : ""}`} aria-pressed={citaId === c.id} onClick={() => elegirCita(c.id)}>
                {c.etiqueta}
              </button>
            ))}
            <button type="button" className={`opcion-fila${!citaId ? " activo" : ""}`} aria-pressed={!citaId} onClick={() => setCitaId("")}>
              Sin cita
            </button>
          </div>
          {cita?.cliente_nombre && (
            <p className="meta" style={{ margin: 0 }}>Le pediremos a {cita.cliente_nombre.split(" ")[0]} que confirme el trabajo. Eso le da su medalla.</p>
          )}
        </section>
      )}

      <section className="tarjeta" aria-labelledby="datos-trabajo">
        <h2 id="datos-trabajo" className="etiqueta">Datos</h2>
        <label className="campo">
          <span className="con-obligatorio">Servicio <em>Obligatorio</em></span>
          <select value={servicioId} onChange={(e) => setServicioId(e.target.value)}>
            {servicios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre} · {duracionTexto(s.duracion_min)} · {pesos(s.precio)}
              </option>
            ))}
          </select>
        </label>
        <div className="campo">
          <span className="con-obligatorio">Tipo de cabello <em>Obligatorio</em></span>
          <div className="opciones-cabello cuatro">
            {CABELLOS.map((c) => (
              <button key={c.valor} type="button" className={`opcion-cabello${cabello === c.valor ? " activo" : ""}`} aria-pressed={cabello === c.valor} onClick={() => setCabello(c.valor)}>
                <strong>{c.texto}</strong>
              </button>
            ))}
          </div>
        </div>
        {equipo.length > 1 && (
          <div className="campo">
            <span>Lo hizo</span>
            <div className="chips-equipo">
              {equipo.map((e) => (
                <button key={e.id} type="button" className={`chip${estilistaId === e.id ? " activo" : ""}`} aria-pressed={estilistaId === e.id} onClick={() => setEstilistaId(e.id)}>
                  {e.nombre.split(" ")[0]}
                </button>
              ))}
            </div>
          </div>
        )}
        <label className="campo">
          <span className="con-obligatorio">Colonia <em>Obligatorio</em></span>
          <input name="colonia" value={colonia} onChange={(e) => setColonia(e.target.value)} />
        </label>
        <label className="campo">
          <span>Nombre del corte</span>
          <input name="titulo" maxLength={60} placeholder="High mullet" autoComplete="off" />
          <small>Opcional. Ayuda a que lo encuentren al buscar ese corte.</small>
        </label>
        <label className="campo">
          <span>Productos que usaste</span>
          <input name="productos" maxLength={300} placeholder="Shampoo tratamiento, cera fijadora, secadora" autoComplete="off" />
          <small>Opcional. Sepáralos con comas.</small>
        </label>
        <label className="fila-separada interruptor-fila">
          <span>
            <strong>Se ve la cara</strong>
            <small>Se publica cuando tu cliente lo confirme.</small>
          </span>
          <input type="checkbox" className="interruptor-check" checked={cara} onChange={(e) => setCara(e.target.checked)} />
        </label>
      </section>

      <p className="meta" style={{ margin: 0, fontSize: 12 }}>
        Sin la foto del trabajo, el servicio, el tipo de cabello y la colonia, el trabajo no se publica. Es lo que hace que aparezca a quien tiene un cabello como el de tu cliente.
      </p>

      {error && <p className="aviso aviso-error" role="alert">{error}</p>}

      <div className="accion-fija con-barra">
        <button className="btn" type="submit" disabled={ocupado || !!faltante}>
          {subiendo ? "Subiendo foto…" : ocupado ? "Guardando…" : faltante ?? (cara ? "Guardar" : "Publicar")}
        </button>
      </div>
    </form>
  );
}
