import Link from "next/link";
import { BarraBarberia } from "@/components/BarraBarberia";
import { Icono } from "@/components/Iconos";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { contextoBarberia } from "@/lib/sesion";
import { DIAS, horaCorta, horarioSugerido, type DiaHorario } from "@/lib/horarios";
import { FormularioEstilista } from "@/app/equipo/FormularioEstilista";
import { FormularioPerfil } from "./FormularioPerfil";
import { SalirBarberia } from "./SalirBarberia";
import { FotoSubible } from "@/components/FotoSubible";
import { guardarMiFoto, responderFoto } from "./acciones";
import { BotonEnviar } from "@/components/BotonEnviar";

export const metadata = { title: "Mi perfil · Nura" };
export const dynamic = "force-dynamic";

export default async function MiPerfil() {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const { supabase, user, salon } = await contextoBarberia();
  const { data: yo } = await supabase
    .from("estilistas")
    .select("*, horarios(dia, inicio, fin)")
    .eq("salon_id", salon.id)
    .eq("usuario_id", user.id)
    .maybeSingle();
  const horarios = ((yo?.horarios ?? []) as { dia: number; inicio: string; fin: string }[]);
  // Solo quien no está en el equipo de otra barbería (el encargado o el
  // barbero independiente) cambia su propio horario.
  const decideSuHorario = salon.rol === "dueno";
  const { count: tamanoEquipo } = decideSuHorario
    ? await supabase.from("estilistas").select("id", { count: "exact", head: true }).eq("salon_id", salon.id).eq("activo", true)
    : { count: 0 };
  const horarioEditable: DiaHorario[] = horarios.length
    ? DIAS.map((d) => {
        const h = horarios.find((x) => x.dia === d.valor);
        return { dia: d.valor, atiende: !!h, inicio: h ? horaCorta(h.inicio) : "10:00", fin: h ? horaCorta(h.fin) : "20:00" };
      })
    : horarioSugerido();

  return (
    <main className="pantalla">
      <div className="contenido">
        <Link href="/cuenta" className="volver">
          <Icono nombre="atras" tamano={18} />
          Cuenta
        </Link>
        <h1 className="titulo">Mi perfil</h1>
        {yo ? (
          <>
            {(yo as { foto_propuesta?: string | null }).foto_propuesta && (
              <section className="tarjeta tarjeta-aviso" id="foto-propuesta" aria-labelledby="titulo-propuesta">
                <strong id="titulo-propuesta" style={{ fontSize: 16 }}>{salon.nombre} propone una foto nueva para tu perfil</strong>
                <div className="comparar-fotos">
                  <figure>
                    {yo.foto_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={yo.foto_url} alt="Tu foto de ahora" />
                    ) : (
                      <span className="avatar">{yo.nombre.charAt(0).toUpperCase()}</span>
                    )}
                    <figcaption>Ahora</figcaption>
                  </figure>
                  <Icono nombre="siguiente" tamano={20} />
                  <figure>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={(yo as { foto_propuesta: string }).foto_propuesta} alt="La foto que propone tu barbería" />
                    <figcaption>Propuesta</figcaption>
                  </figure>
                </div>
                <span className="meta">Sale en la página de la barbería y junto a tus trabajos. Solo se usa si la aceptas.</span>
                <form action={responderFoto}>
                  <input type="hidden" name="respuesta" value="aceptar" />
                  <BotonEnviar cargando="Guardando…" pantalla="Poniendo tu foto nueva…">
                    Usar esta foto
                  </BotonEnviar>
                </form>
                <form action={responderFoto}>
                  <input type="hidden" name="respuesta" value="rechazar" />
                  <BotonEnviar className="btn btn-texto ancho" cargando="Un momento…" style={{ color: "var(--tinta-600)" }}>
                    Prefiero la mía
                  </BotonEnviar>
                </form>
              </section>
            )}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <FotoSubible salonId={salon.id} carpeta="perfil" forma="circulo" actual={yo.foto_url} inicial={yo.nombre.charAt(0).toUpperCase()} guardar={guardarMiFoto} />
              <span className="meta">Sale en la página de {salon.nombre} y junto a tus trabajos.</span>
              <Link href="/tu/perfil" className="meta" style={{ color: "var(--accion-500)", fontWeight: 700, textDecoration: "none" }}>
                Tu foto personal y tu celular
              </Link>
            </div>
            <FormularioPerfil nombre={yo.nombre} especialidades={yo.especialidades ?? []} acerca={(yo as { acerca?: string | null }).acerca ?? null} />
            {decideSuHorario ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <FormularioEstilista
                  estilista={{ id: yo.id, nombre: yo.nombre, especialidades: yo.especialidades ?? [], acerca: null }}
                  horario={horarioEditable}
                  esSugerido={horarios.length === 0}
                  soloHorario
                />
                <span className="meta">
                  {(tamanoEquipo ?? 0) <= 1 ? "Atiendes por tu cuenta, así que tú decides tu horario." : "Como encargado, tú decides tu horario. El de tu equipo se cambia en Equipo y horarios."}
                </span>
              </div>
            ) : (
            <section className="tarjeta" aria-labelledby="mi-horario">
              <h2 id="mi-horario" className="etiqueta">Mi horario</h2>
              <ul className="lista-pendientes">
                {DIAS.map((d) => {
                  const h = horarios.find((x) => x.dia === d.valor);
                  return (
                    <li key={d.valor} style={{ justifyContent: "space-between" }}>
                      <span>{d.texto}</span>
                      <span className="meta">{h ? `${horaCorta(h.inicio)} a ${horaCorta(h.fin)}` : "Descansa"}</span>
                    </li>
                  );
                })}
              </ul>
              <span className="meta">
                Tu horario lo pone el encargado de {salon.nombre}. Si quieres manejar tu propio horario, puedes salir de la barbería y abrir tu página como barbero independiente.
              </span>
            </section>
            )}
          </>
        ) : (
          <p className="aviso aviso-neutro">Tu encargado todavía no liga tu cuenta a un perfil del equipo.</p>
        )}
        {salon.rol === "estilista" && <SalirBarberia salon={salon.nombre} />}
      </div>
      <BarraBarberia activa="perfil" />
    </main>
  );
}
