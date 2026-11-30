"use client";

import Link from "next/link";

export const COOKIE_VISITA = "nura_visita";

// "Busco quién me atienda": entra directo a ver trabajos, sin cuenta.
// Se recuerda la elección para que la próxima vez abra en Descubrir.
export function BotonBuscar() {
  return (
    <Link
      href="/inicio"
      className="btn"
      onClick={() => {
        document.cookie = `${COOKIE_VISITA}=cliente; Max-Age=${60 * 60 * 24 * 180}; Path=/; SameSite=Lax`;
      }}
    >
      Busco quién me atienda
    </Link>
  );
}
