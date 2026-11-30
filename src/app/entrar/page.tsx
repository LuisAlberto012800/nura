import Link from "next/link";
import { BotonesProveedor } from "@/components/BotonesProveedor";
import { Icono } from "@/components/Iconos";
import { Logo } from "@/components/Logo";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { FormularioEntrar } from "./FormularioEntrar";
import { limpiarVolver } from "@/lib/volver";
import { redirect } from "next/navigation";
import { sesionActual } from "@/lib/sesion";

export const metadata = { title: "Iniciar sesión · Nura" };
export const dynamic = "force-dynamic";

export default async function Entrar({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const sp = await searchParams;
  const volver = limpiarVolver(sp.volver);
  // Si ya tiene sesión (por ejemplo, se renovó en el camino), sigue a donde iba.
  if (volver && (await sesionActual()).user) redirect(volver);
  const reservando = !!volver && /^\/b\/[^/]+\/reservar/.test(volver);
  const registro = `/registro/cuenta?rol=cliente${volver ? `&volver=${encodeURIComponent(volver)}` : ""}`;
  return (
    <main className="pantalla">
      <div className="contenido" style={{ gap: 22 }}>
        <Link href={reservando && volver ? volver : "/"} className="volver">
          <Icono nombre="atras" tamano={18} />
          {reservando ? "Tu reserva" : "Inicio"}
        </Link>
        <Logo alto={34} />
        <div>
          <h1 className="titulo">{reservando ? "Entra para apartar tu cita" : volver ? "Entra para continuar" : "Qué gusto verte de nuevo"}</h1>
          <p className="subtitulo">
            {reservando ? "Así ves tu cita en Reservas. Tu día y hora te esperan al regresar." : "Entra con la misma forma que usaste al registrarte."}
          </p>
        </div>
        {sp.aviso === "proveedor" && (
          <p className="aviso aviso-error" role="alert">No pudimos conectar con ese servicio. Intenta de nuevo o entra con tu correo.</p>
        )}
        <BotonesProveedor rol={volver ? "cliente" : undefined} volver={volver} />
        <FormularioEntrar modo="entrar" volver={volver} />
        <p className="meta" style={{ textAlign: "center" }}>
          ¿No tienes cuenta? <Link href={volver ? registro : "/registro"}>{volver ? "Crea una con tu correo" : "Regístrate"}</Link>
        </p>
      </div>
    </main>
  );
}
