"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icono } from "./Iconos";
import { Ventana } from "./Ventana";
import { AjustarFoto } from "./AjustarFoto";
import { Cargador } from "./Cargador";
import { crearClienteNavegador } from "@/lib/supabase/navegador";
import { SUPABASE_URL } from "@/lib/supabase/config";

// Foto que se cambia con un toque: de perfil (círculo) o de portada (banda ancha).
// Se reduce en el teléfono, se sube a la carpeta del salón (o a `ruta`, por
// ejemplo la carpeta personal perfiles/<cuenta>) y se guarda.
// Si `guardar` responde { propuesta: true }, la foto quedó esperando que el
// barbero la acepte: la que se ve no cambia y la pantalla se actualiza.
export function FotoSubible({
  salonId,
  carpeta,
  ruta,
  actual,
  forma,
  inicial,
  guardar,
  tituloOpciones,
}: {
  salonId?: string;
  carpeta?: "perfil" | "portada";
  ruta?: string;
  actual: string | null;
  forma: "circulo" | "portada";
  inicial?: string;
  guardar: (url: string | null) => Promise<{ error?: string; propuesta?: boolean }>;
  tituloOpciones?: string;
}) {
  const router = useRouter();
  const [foto, setFoto] = useState(actual);
  // Si la foto cambia desde otro lado (por ejemplo, al aceptar la que propuso
  // la barbería), se muestra la nueva.
  useEffect(() => setFoto(actual), [actual]);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, iniciar] = useTransition();
  const [confirmar, setConfirmar] = useState(false);
  const [opciones, setOpciones] = useState(false);
  const [quitando, setQuitando] = useState(false);
  const esPerfil = forma === "circulo";

  // Quitar la foto: se guarda vacía y el archivo se borra del almacenamiento.
  const quitar = async () => {
    setQuitando(true);
    setError(null);
    const r = await guardar(null);
    setQuitando(false);
    setConfirmar(false);
    if (r.error) return setError(r.error);
    setFoto(null);
    iniciar(() => {});
  };
  const entrada = useRef<HTMLInputElement>(null);
  const [porAjustar, setPorAjustar] = useState<File | null>(null);

  // Al elegir la foto primero se ajusta (acomodar y acercar) y luego se sube.
  const elegir = (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;
    setError(null);
    setPorAjustar(archivo);
  };

  const subir = async (cuerpo: Blob) => {
    setPorAjustar(null);
    setSubiendo(true);
    try {
      const archivo = `${ruta ?? `${salonId}/${carpeta}`}/${crypto.randomUUID()}.jpg`;
      const { error: errorSubida } = await crearClienteNavegador()
        .storage.from("trabajos")
        .upload(archivo, cuerpo, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (errorSubida) throw errorSubida;
      const url = `${SUPABASE_URL}/storage/v1/object/public/trabajos/${archivo}`;
      const r = await guardar(url);
      if (r.error) throw new Error(r.error);
      if (r.propuesta) iniciar(() => router.refresh());
      else {
        setFoto(url);
        iniciar(() => {});
      }
    } catch (x) {
      setError(x instanceof Error && x.message.length < 120 ? x.message : "No se pudo subir la foto. Revisa tu internet e intenta de nuevo.");
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <div className={`foto-subible ${forma === "portada" ? "banda" : "circulo"}`}>
      <button
        type="button"
        className="foto-subible-boton"
        onClick={() => (foto ? setOpciones(true) : entrada.current?.click())}
        disabled={subiendo}
        aria-haspopup={foto ? "dialog" : undefined}
        aria-label={foto ? (esPerfil ? "Opciones de tu foto de perfil" : "Opciones de la portada") : "Agregar foto"}
      >
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto} alt="" />
        ) : forma === "circulo" ? (
          <span className="inicial">{inicial ?? ""}</span>
        ) : (
          <span className="vacia">
            <Icono nombre="foto" tamano={26} />
            Agrega una portada
          </span>
        )}
        <span className="insignia-camara" aria-hidden="true">
          <Icono nombre="camara" tamano={16} />
        </span>
        {subiendo && (
          <span className="cargando">
            <Cargador tamano={esPerfil ? 44 : 64} velocidad={0.7} etiqueta="Subiendo foto" />
          </span>
        )}
      </button>
      <input ref={entrada} type="file" accept="image/*" hidden onChange={elegir} />
      {porAjustar && (
        <AjustarFoto archivo={porAjustar} forma={forma} aspecto={16 / 7} ladoSalida={esPerfil ? 720 : 1600} onListo={subir} onCancelar={() => setPorAjustar(null)} />
      )}
      {opciones && (
        <Ventana
          titulo={tituloOpciones ?? (esPerfil ? "Tu foto de perfil" : "Foto de portada")}
          onCerrar={() => setOpciones(false)}
          acciones={
            <button type="button" className="btn btn-texto ancho" style={{ color: "var(--tinta-600)" }} onClick={() => setOpciones(false)}>
              Cancelar
            </button>
          }
        >
          <ul className="opciones-ventana">
            <li>
              <button
                type="button"
                onClick={() => {
                  setOpciones(false);
                  entrada.current?.click();
                }}
                autoFocus
              >
                Cambiar foto
              </button>
            </li>
            <li>
              <button
                type="button"
                className="peligro"
                onClick={() => {
                  setOpciones(false);
                  setConfirmar(true);
                }}
              >
                {esPerfil ? "Eliminar foto de perfil" : "Quitar portada"}
              </button>
            </li>
          </ul>
        </Ventana>
      )}
      {confirmar && (
        <Ventana
          titulo={esPerfil ? "¿Eliminar tu foto de perfil?" : "¿Quitar la portada?"}
          onCerrar={() => setConfirmar(false)}
          acciones={
            <>
              <button type="button" className="btn btn-peligro" onClick={quitar} disabled={quitando}>
                {quitando ? "Eliminando…" : esPerfil ? "Sí, eliminar foto" : "Sí, quitar portada"}
              </button>
              <button type="button" className="btn btn-texto ancho" style={{ color: "var(--tinta-600)" }} onClick={() => setConfirmar(false)} autoFocus>
                Cancelar
              </button>
            </>
          }
        >
          <p style={{ margin: 0 }}>
            {esPerfil ? `En tu lugar se mostrará tu inicial${inicial ? ` (${inicial})` : ""}. Puedes subir otra cuando quieras.` : "Tu página se mostrará sin foto de portada. Puedes subir otra cuando quieras."}
          </p>
        </Ventana>
      )}
      {error && <p className="aviso aviso-error" role="alert" style={{ margin: 0 }}>{error}</p>}
    </div>
  );
}
