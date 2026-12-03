// Animación de carga de Nura: el espejo se traza y la cuenta cae y rebota.
// Los colores siguen a la marca (también en modo oscuro).
export function Cargador({ tamano = 120, velocidad = 1, etiqueta = "Cargando" }: { tamano?: number; velocidad?: number; etiqueta?: string }) {
  return (
    <svg
      className="lg-dd"
      viewBox="82 78 460 460"
      width={tamano}
      height={tamano}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={etiqueta}
      style={{ overflow: "visible", ["--s" as string]: velocidad }}
    >
      <path
        className="p"
        d="M305 175H281A75 75 0 0 0 206 250V340A100 100 0 0 0 306 440H317A100 100 0 0 0 417 340V287"
        pathLength={100}
        strokeWidth={52}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ stroke: "var(--ink, var(--marca))" }}
      />
      <circle className="d" cx="395" cy="198" r="32" style={{ fill: "var(--accent, var(--accion-500))" }} />
    </svg>
  );
}
