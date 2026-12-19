import Link from "next/link";
import { EleccionRol } from "@/components/EleccionRol";
import { Icono } from "@/components/Iconos";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { correoValido } from "@/lib/formato";

export const metadata = { title: "Crear cuenta · Nura" };
export const dynamic = "force-dynamic";

export default async function Registro({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!supabaseConfigurado) return <SinConfigurar />;
  // Viene de "Olvidé mi contraseña" con un correo sin cuenta: se pasa al formulario.
  const correo = correoValido((await searchParams).correo);
  const extra = correo ? `&correo=${encodeURIComponent(correo)}` : "";
  return (
    <main className="pantalla">
      <div className="contenido" style={{ gap: 22 }}>
        <Link href="/" className="volver">
          <Icono nombre="atras" tamano={18} />
          Inicio
        </Link>
        <div>
          <h1 className="titulo">¿Cómo vas a usar Nura?</h1>
          <p className="subtitulo">Así te mostramos lo que te sirve desde el primer momento.</p>
        </div>
        <EleccionRol destino={(rol) => `/registro/cuenta?rol=${rol}${extra}`} />
        <p className="meta" style={{ textAlign: "center" }}>
          ¿Ya tienes cuenta? <Link href="/entrar">Inicia sesión</Link>
        </p>
      </div>
    </main>
  );
}
