// Recuerda la pantalla anterior (solo en esta pestaña), para que las flechas
// de regresar vuelvan atrás en lugar de abrir la pantalla otra vez. Abrirla
// otra vez creaba bucles: Reservar -> barbería -> (atrás) Reservar -> …
// Se guarda en la pestaña (sessionStorage) para que funcione también cuando
// una pantalla se carga completa, por ejemplo desde un enlace.
const ANTERIOR = "nura_anterior";
const ACTUAL = "nura_actual";

// Se llama en cada cambio de pantalla.
export function registrarPantalla(ruta: string) {
  try {
    const actual = sessionStorage.getItem(ACTUAL);
    if (actual && actual !== ruta) sessionStorage.setItem(ANTERIOR, actual);
    sessionStorage.setItem(ACTUAL, ruta);
  } catch {
    // Sin almacenamiento (modo privado estricto): las flechas usan su enlace.
  }
}

export function pantallaAnterior(): string | null {
  try {
    return sessionStorage.getItem(ANTERIOR);
  } catch {
    return null;
  }
}
