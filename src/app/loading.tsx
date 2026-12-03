import { Cargador } from "@/components/Cargador";

// Se muestra al instante mientras llega la siguiente pantalla.
export default function Cargando() {
  return (
    <main className="pantalla-carga" aria-busy="true">
      <Cargador />
    </main>
  );
}
