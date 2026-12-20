import { redirect } from "next/navigation";
import { BarraClienta } from "@/components/BarraClienta";
import { Encabezado } from "@/components/Encabezado";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { sesionActual } from "@/lib/sesion";
import { cabellosGuardados } from "@/lib/formato";
import { ListaCabello } from "./ListaCabello";
import { FormularioCelular } from "./FormularioCelular";
import { FotoSubible } from "@/components/FotoSubible";
import { guardarFotoPersonal } from "../acciones";

export const metadata = { title: "Mi perfil · Nura" };
export const dynamic = "force-dynamic";

export default async function MiPerfil() {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const { supabase, user } = await sesionActual();
  if (!user) redirect("/entrar?volver=%2Ftu%2Fperfil");
  // getClaims no trae los datos más recientes de la cuenta; los pedimos completos.
  const {
    data: { user: cuenta },
  } = await supabase.auth.getUser();
  const meta = cuenta?.user_metadata ?? {};
  const nombre = (meta.full_name || meta.name || "") as string;

  return (
    <main className="pantalla">
      <div className="contenido">
        <Encabezado titulo="Mi perfil" volver="/tu" />

        <div className="fila" style={{ gap: 14 }}>
          <FotoSubible
            ruta={`perfiles/${user.id}`}
            forma="circulo"
            actual={(meta.foto as string | undefined) ?? null}
            inicial={(nombre || cuenta?.email || "T").charAt(0).toUpperCase()}
            guardar={guardarFotoPersonal}
            tituloOpciones="Tu foto personal"
          />
          <div style={{ minWidth: 0 }}>
            <strong style={{ fontSize: 18 }}>{nombre || "Tu cuenta"}</strong>
            <p className="meta" style={{ margin: 0, overflow: "hidden", textOverflow: "ellipsis" }}>
              {cuenta?.email ?? cuenta?.phone}
            </p>
          </div>
        </div>

        <section className="tarjeta" aria-labelledby="mi-celular">
          <h2 id="mi-celular" className="etiqueta">Mi celular</h2>
          <FormularioCelular actual={(meta.telefono as string | undefined) ?? null} />
        </section>

        <section className="tarjeta" aria-labelledby="mi-cabello">
          <h2 id="mi-cabello" className="etiqueta">Mi cabello</h2>
          <p className="meta" style={{ margin: 0 }}>Marca uno o varios. Tu inicio muestra primero trabajos en cabello como el tuyo.</p>
          <ListaCabello guardados={cabellosGuardados(meta)} />
        </section>
      </div>
      <BarraClienta activa="tu" />
    </main>
  );
}
