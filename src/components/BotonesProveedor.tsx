import { entrarConProveedor } from "@/app/entrar/acciones";
import { PROVEEDORES, type Proveedor, type Rol } from "@/lib/rol";

const TEXTO: Record<Proveedor, string> = { google: "Continuar con Google", facebook: "Continuar con Facebook" };

function Marca({ proveedor }: { proveedor: Proveedor }) {
  if (proveedor === "google") {
    return (
      <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="12" fill="#1877F2" />
      <path fill="#fff" d="M13.4 19.5v-6.3h2.1l.3-2.5h-2.4V9.2c0-.7.2-1.2 1.2-1.2h1.3V5.8c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.2-3.2 3.3v1.8H8.7v2.5h2.1v6.3z" />
    </svg>
  );
}

// Botones de Google y Facebook. Solo aparecen los que ya están encendidos.
export function BotonesProveedor({ rol, volver }: { rol?: Rol; volver?: string | null }) {
  if (PROVEEDORES.length === 0) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {PROVEEDORES.map((p) => (
        <form key={p} action={entrarConProveedor}>
          <input type="hidden" name="proveedor" value={p} />
          {rol && <input type="hidden" name="rol" value={rol} />}
          {volver && <input type="hidden" name="volver" value={volver} />}
          <button type="submit" className="btn btn-proveedor">
            <Marca proveedor={p} />
            {TEXTO[p]}
          </button>
        </form>
      ))}
      <div className="separador" role="separator">
        <span>o con tu correo</span>
      </div>
    </div>
  );
}
