import Link from "next/link";

// Cupones y tarjeta de lealtad viven juntos en el menú: estas pestañas
// cambian entre una y otra.
export function PestanasPromociones({ activa }: { activa: "cupones" | "lealtad" }) {
  return (
    <nav className="segmentado" aria-label="Cupones y tarjeta de lealtad">
      <Link href="/cupones" aria-current={activa === "cupones" ? "page" : undefined}>
        Cupones
      </Link>
      <Link href="/lealtad" aria-current={activa === "lealtad" ? "page" : undefined}>
        Tarjeta de lealtad
      </Link>
    </nav>
  );
}
