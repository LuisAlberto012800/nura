// "Volver": a qué pantalla regresa la persona después de entrar (por ejemplo,
// a la reserva que estaba haciendo). Solo se aceptan rutas de la propia app.
export function limpiarVolver(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const v = valor.trim();
  if (!v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\") || v.length > 500) return null;
  if (/^\/(entrar|registro|auth|api)\b/.test(v)) return null;
  return v;
}
