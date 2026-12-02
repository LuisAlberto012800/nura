// Tarjeta de lealtad: cuántos sellos tiene y qué beneficios da en cada uno.
export type Beneficio = { id?: string; en_sello: number; descripcion: string };
export type Tarjeta = { id: string; nombre: string; espacios: number; activa: boolean; beneficios: Beneficio[] };

export const ESPACIOS_MIN = 3;
export const ESPACIOS_MAX = 30;

// Beneficios agrupados por sello (varios en el mismo sello = el cliente elige uno).
export function porSello<B extends Beneficio>(beneficios: B[]): Map<number, B[]> {
  const m = new Map<number, B[]>();
  for (const b of [...beneficios].sort((a, z) => a.en_sello - z.en_sello)) m.set(b.en_sello, [...(m.get(b.en_sello) ?? []), b]);
  return m;
}

// "Visita 5: barba gratis · Visita 10: corte gratis o 50% en tinte"
export function resumenBeneficios(beneficios: Beneficio[]): string {
  return [...porSello(beneficios)].map(([n, bs]) => `Visita ${n}: ${bs.map((b) => b.descripcion.toLowerCase()).join(" o ")}`).join(" · ");
}
