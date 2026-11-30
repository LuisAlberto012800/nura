// Distancia entre quien busca y cada barbería. La ubicación de la persona
// solo vive en una cookie de su propio teléfono; nunca se guarda en la base.
export const COOKIE_CERCA = "nura_cerca";
export type Punto = { lat: number; lng: number };

export function leerCerca(valor: string | undefined): Punto | null {
  const [lat, lng] = (valor ?? "").split(",").map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

// Kilómetros en línea recta (fórmula del haversine).
export function km(a: Punto, b: Punto): number {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

// "a 300 m", "a 1.4 km", "a 12 km"
export function textoDistancia(k: number): string {
  if (k < 1) return `a ${Math.max(100, Math.round((k * 1000) / 100) * 100)} m`;
  if (k < 10) return `a ${k.toFixed(1)} km`;
  return `a ${Math.round(k)} km`;
}
