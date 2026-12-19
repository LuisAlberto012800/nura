import Link from "next/link";
import { redirect } from "next/navigation";
import { BotonesProveedor } from "@/components/BotonesProveedor";
import { Icono } from "@/components/Iconos";
import { SinConfigurar } from "@/components/SinConfigurar";
import { FormularioEntrar } from "@/app/entrar/FormularioEntrar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { esRol } from "@/lib/rol";
import { correoValido } from "@/lib/formato";
import { limpiarVolver } from "@/lib/volver";

export const metadata = { title: "Crear cuenta · Nura" };
export const dynamic = "force-dynamic";

export default async function RegistroCuenta({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const sp = await searchParams;
  const rol = sp.rol;
  if (!esRol(rol)) redirect("/registro");
  const volver = limpiarVolver(sp.volver);
  const correo = correoValido(sp.correo);

  const profesional = rol === "profesional";
  return (
    <main className="pantalla">
      <div className="contenido" style={{ gap: 22 }}>
        <Link href={volver ?? "/"} className="volver">
          <Icono nombre="atras" tamano={18} />
          {volver ? "Regresar" : "Inicio"}
        </Link>
        <div>
          <span className="etiqueta">{profesional ? "Estilista o barbero" : "Busco quién me atienda"}</span>
          <h1 className="titulo" style={{ marginTop: 6 }}>
            {profesional ? "Tu trabajo merece llevar tu nombre." : "Mira el trabajo de quien está cerca."}
          </h1>
          <p className="subtitulo">{correo ? `Crea tu cuenta con ${correo}: solo falta tu contraseña.` : "Crea tu cuenta para empezar."}</p>
        </div>
        <BotonesProveedor rol={rol} volver={volver} />
        <FormularioEntrar modo="crear" rol={rol} volver={volver} correoInicial={correo} />
        <p className="meta" style={{ textAlign: "center" }}>
          ¿Ya tienes cuenta? <Link href={volver ? `/entrar?volver=${encodeURIComponent(volver)}` : "/entrar"}>Inicia sesión</Link>
        </p>
      </div>
    </main>
  );
}
