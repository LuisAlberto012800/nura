import Link from "next/link";
import { notFound } from "next/navigation";
import { Icono } from "@/components/Iconos";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { contextoEncargado } from "@/lib/sesion";
import { DIAS, horaCorta, horarioSugerido, type DiaHorario } from "@/lib/horarios";
import { cambiarActivo, guardarFotoBarbero, retirarPropuesta } from "../acciones";
import { FotoSubible } from "@/components/FotoSubible";
import { FormularioInvitar } from "../FormularioInvitar";
import { urlBase } from "@/lib/url";
import { FormularioEstilista } from "../FormularioEstilista";
import { BotonBaja, BotonEliminar } from "../MasBarbero";
import { BotonEnviar } from "@/components/BotonEnviar";
import { BarraBarberia } from "@/components/BarraBarberia";

export const metadata = { title: "Estilista · Nura" };
export const dynamic = "force-dynamic";

export default async function EditarEstilista({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user, salon } = await contextoEncargado();

  // Las reglas de la base de datos solo devuelven estilistas del salón propio.
  const { data: estilista } = await supabase
    .from("estilistas")
    .select("*, horarios(dia, inicio, fin)")
    .eq("id", id)
    .maybeSingle();
  if (!estilista) notFound();

  const guardado = (estilista.horarios ?? []) as { dia: number; inicio: string; fin: string }[];
  const esSugerido = guardado.length === 0;
  const horario: DiaHorario[] = esSugerido
    ? horarioSugerido()
    : DIAS.map((d) => {
        const h = guardado.find((x) => x.dia === d.valor);
        return h
          ? { dia: d.valor, atiende: true, inicio: horaCorta(h.inicio), fin: horaCorta(h.fin) }
          : { dia: d.valor, atiende: false, inicio: "10:00", fin: "20:00" };
      });
  const esYo = estilista.usuario_id === user.id;
  const primero = String(estilista.nombre).split(" ")[0];
  const propuesta = (estilista as { foto_propuesta?: string | null }).foto_propuesta ?? null;
  const invitacion = `${await urlBase()}/unirme/${salon.slug}`;
  const { count: pendientes } = await supabase
    .from("citas")
    .select("id", { count: "exact", head: true })
    .eq("estilista_id", estilista.id)
    .in("estado", ["por_confirmar", "confirmada"])
    .gte("inicio", new Date().toISOString());

  return (
    <main className="pantalla">
      <div className="contenido">
        <Link href="/equipo" className="volver">
          <Icono nombre="atras" tamano={18} />
          Equipo
        </Link>
        <div>
          <h1 className="titulo">{estilista.nombre}</h1>
          {esYo && <p className="subtitulo">Este es tu perfil.</p>}
          {!esYo && estilista.usuario_id && <p className="subtitulo">Tiene cuenta en Nura: ve la agenda y sube sus trabajos. El horario solo lo cambias tú.</p>}
        </div>
        <section className="foto-barbero" aria-label={`Foto de ${primero}`}>
          <FotoSubible
            salonId={salon.id}
            carpeta="perfil"
            forma="circulo"
            actual={estilista.foto_url ?? null}
            inicial={primero.charAt(0).toUpperCase()}
            guardar={guardarFotoBarbero.bind(null, estilista.id)}
            tituloOpciones={esYo ? "Tu foto de perfil" : `Foto de ${primero}`}
          />
          <span className="meta">
            {esYo
              ? "Tu foto en la página de la barbería."
              : estilista.usuario_id
                ? `Sale en tu página. Si la cambias, ${primero} tiene que aceptarla desde su perfil.`
                : "Sale en tu página y junto a sus trabajos."}
          </span>
        </section>
        {propuesta && (
          <section className="tarjeta propuesta-foto" aria-label="Foto esperando respuesta">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={propuesta} alt="" className="propuesta-miniatura" />
            <div style={{ minWidth: 0, flex: 1 }}>
              <strong>Esperando que {primero} acepte esta foto</strong>
              <span className="meta" style={{ display: "block" }}>Mientras tanto sigue su foto de ahora.</span>
            </div>
            <form action={retirarPropuesta}>
              <input type="hidden" name="id" value={estilista.id} />
              <BotonEnviar className="btn btn-texto" cargando="Un momento…" style={{ color: "var(--tinta-600)", width: "auto" }}>
                Retirar
              </BotonEnviar>
            </form>
          </section>
        )}
        {sp.creado && (
          <p className="aviso aviso-exito" role="status" style={{ margin: 0 }}>
            Listo, agregaste a {primero}. Revisa su horario y toca Guardar.
          </p>
        )}
        {sp.nuevo && (
          <p className="aviso aviso-exito" role="status" style={{ margin: 0 }}>
            Ya es parte de tu equipo. Revisa su horario y toca Guardar.
          </p>
        )}

        <FormularioEstilista
          estilista={{
            id: estilista.id,
            nombre: estilista.nombre,
            especialidades: estilista.especialidades ?? [],
            acerca: (estilista as { acerca?: string | null }).acerca ?? null,
          }}
          horario={horario}
          esSugerido={esSugerido}
        />
        {/* Mientras se crea (creado=1) no se ofrece ligar su cuenta ni darlo de
            baja: eso aparece al editar después un perfil que ya existe. */}
        {!esYo && !estilista.usuario_id && estilista.activo && !sp.creado && (
          <section className="tarjeta" aria-labelledby="ligar-cuenta">
            <h2 id="ligar-cuenta" className="etiqueta">¿{primero} ya tiene cuenta en Nura?</h2>
            <p className="meta" style={{ margin: 0 }}>
              Mándale una invitación a su celular. Al aceptarla, este perfil queda ligado a su cuenta: conserva su horario y sus citas, y ve su agenda.
            </p>
            <FormularioInvitar invitacion={invitacion} salon={salon.nombre} estilista={estilista.id} />
          </section>
        )}

        {!esYo && estilista.activo && !sp.creado && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <BotonBaja id={estilista.id} nombre={estilista.nombre} conCuenta={!!estilista.usuario_id} citas={pendientes ?? 0} />
            <p className="meta">Deja de aparecer en la agenda y en tu página. Se conservan sus citas y trabajos.</p>
          </div>
        )}
        {!esYo && !estilista.activo && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <form action={cambiarActivo}>
              <input type="hidden" name="id" value={estilista.id} />
              <input type="hidden" name="activo" value="false" />
              <BotonEnviar className="btn btn-sec" pantalla={`Regresando a ${estilista.nombre.split(" ")[0]} al equipo…`}>
                Volver a activar
              </BotonEnviar>
            </form>
            <BotonEliminar id={estilista.id} nombre={estilista.nombre} className="btn btn-sec boton-eliminar" />
            <p className="meta">Eliminar borra su perfil y su historial de citas. Sus trabajos se quedan en tu portafolio.</p>
          </div>
        )}
      </div>
      <BarraBarberia activa="equipo" soloEscritorio />
    </main>
  );
}
