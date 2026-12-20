import Link from "next/link";
import { cookies } from "next/headers";
import { BarraClienta } from "@/components/BarraClienta";
import { Espejo, Logo } from "@/components/Logo";
import { Icono } from "@/components/Iconos";
import { SinConfigurar } from "@/components/SinConfigurar";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { sesionActual } from "@/lib/sesion";
import { CATEGORIAS, cabellosGuardados } from "@/lib/formato";
import { FeedDescubrir, type ItemFeed } from "./FeedDescubrir";
import { MenuCliente } from "@/components/MenuCliente";
import { medallaSalon, medallaTrabajo } from "@/lib/medallas";
import { COOKIE_CERCA, km, leerCerca, textoDistancia } from "@/lib/distancia";
import { PedirUbicacion } from "@/components/PedirUbicacion";

export const metadata = { title: "Descubrir · Nura" };
export const dynamic = "force-dynamic";

const CABELLOS = [
  { valor: "lacio", texto: "Lacio" },
  { valor: "ondulado", texto: "Ondulado" },
  { valor: "rizado", texto: "Rizado" },
  { valor: "afro", texto: "Afro" },
] as const;

type Trabajo = {
  id: string;
  salon_id: string;
  distanciaKm?: number;
  titulo: string | null;
  foto_despues: string;
  foto_antes: string | null;
  tipo_cabello: string;
  categoria: string;
  colonia: string;
  confirmacion: string;
  medalla_cliente: number | null;
  duracion_min: number | null;
  servicio: { id: string; nombre: string; precio: number } | null;
  salon: { nombre: string; slug: string; whatsapp: string | null; local_verificado_en: string | null; identidad_verificada_en: string | null } | null;
  estilista: { id: string; nombre: string } | null;
};

const nombreCorto = (m: Record<string, unknown> | undefined) => {
  const n = String(m?.full_name || m?.name || "").trim();
  return n ? n.split(" ")[0] : "Tu cuenta";
};

export default async function Descubrir({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!supabaseConfigurado) return <SinConfigurar />;
  const sp = await searchParams;
  // La sesión se revisa sin ir a Supabase (más rápido que pedir el usuario).
  const { supabase, user } = await sesionActual();
  // Se ve sin cuenta: la cuenta solo se pide al reservar.
  const cerca = leerCerca((await cookies()).get(COOKIE_CERCA)?.value);

  // Los tipos de cabello guardados en "Mi perfil" son el filtro por defecto.
  const guardados = cabellosGuardados(user?.user_metadata);
  const filtro: string[] = sp.cabello === "todos" ? [] : sp.cabello ? [sp.cabello].filter((c) => CABELLOS.some((x) => x.valor === c)) : guardados;
  const servicio = CATEGORIAS.some((c) => c.valor === sp.servicio) ? sp.servicio : undefined;
  const q = (sp.q ?? "").trim().slice(0, 60);

  const consulta = supabase
    .from("trabajos")
    .select("id, salon_id, titulo, foto_despues, foto_antes, tipo_cabello, categoria, colonia, duracion_min, confirmacion, medalla_cliente, servicio:servicios(id, nombre, precio), salon:salones(nombre, slug, whatsapp, local_verificado_en, identidad_verificada_en), estilista:estilistas(id, nombre)")
    .eq("publicado", true)
    .order("creado_en", { ascending: false })
    // Sin filtros en la consulta: el cabello y el servicio se filtran en el
    // teléfono, al instante, sin volver a cargar la pantalla.
    .limit(q || cerca ? 150 : 120);
  const buscaNombres = q.length >= 2;
  const [{ data }, { data: dUbicaciones }, { data: dSalones }, { data: dBarberos }] = await Promise.all([
    consulta,
    // Ubicación de las barberías (si aún no corre la migración 0008, simplemente no hay distancias).
    cerca ? supabase.from("salones").select("id, lat, lng").not("lat", "is", null) : Promise.resolve({ data: null }),
    // Con búsqueda: también barberías y barberos por su nombre (solo los publicados).
    buscaNombres ? supabase.from("salones").select("id, nombre, slug, colonia, portada_url").eq("publicado", true).limit(300) : Promise.resolve({ data: null }),
    buscaNombres
      ? supabase.from("estilistas").select("id, nombre, foto_url, salon_id, salon:salones(nombre, slug, colonia)").eq("activo", true).limit(500)
      : Promise.resolve({ data: null }),
  ]);
  const ubicaciones = new Map(((dUbicaciones ?? []) as { id: string; lat: number; lng: number }[]).map((u) => [u.id, u]));
  // Búsqueda por texto: servicio, título, quién lo hizo, barbería o colonia.
  const sinAcentos = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const palabras = sinAcentos(q).split(/\s+/).filter(Boolean);
  const trabajos: Trabajo[] = ((data ?? []) as unknown as Trabajo[]).filter((t) => {
    if (!palabras.length) return true;
    const texto = sinAcentos([t.titulo, t.servicio?.nombre, t.categoria, t.tipo_cabello, t.estilista?.nombre, t.salon?.nombre, t.colonia].filter(Boolean).join(" "));
    return palabras.every((p) => texto.includes(p));
  });
  // Con ubicación: primero lo más cerca; las barberías sin ubicación van después.
  if (cerca) {
    for (const t of trabajos) {
      const u = ubicaciones.get(t.salon_id);
      if (u) t.distanciaKm = km(cerca, u);
    }
    trabajos.sort((a, b) => (a.distanciaKm ?? Infinity) - (b.distanciaKm ?? Infinity));
  }
  trabajos.splice(120);

  // Con búsqueda los trabajos salen en lista con sus productos y la estrella de favoritos.
  // Ambas consultas toleran que falten las actualizaciones 0009 y 0012.
  const idsLista = q ? trabajos.map((t) => t.id) : [];
  const [{ data: dProductos }, { data: dFavoritos }] = idsLista.length
    ? await Promise.all([
        supabase.from("trabajos").select("id, productos").in("id", idsLista),
        user ? supabase.from("guardados").select("trabajo_id").in("trabajo_id", idsLista) : Promise.resolve({ data: null }),
      ])
    : [{ data: null }, { data: null }];
  const productosDe = new Map(((dProductos ?? []) as { id: string; productos?: string[] }[]).map((x) => [x.id, x.productos ?? []]));
  const favoritos = new Set(((dFavoritos ?? []) as { trabajo_id: string }[]).map((x) => x.trabajo_id));

  // Barberías y barberos cuyo nombre coincide (sin importar acentos ni mayúsculas).
  const coincide = (nombre: string) => palabras.length > 0 && palabras.every((p) => sinAcentos(nombre).includes(p));
  const distanciaDe = (salonId: string) => {
    const u = cerca ? ubicaciones.get(salonId) : undefined;
    return u && cerca ? km(cerca, u) : undefined;
  };
  const porCercania = <T extends { salonId: string }>(lista: T[]) =>
    cerca ? lista.sort((a, b) => (distanciaDe(a.salonId) ?? Infinity) - (distanciaDe(b.salonId) ?? Infinity)) : lista;
  const salones = porCercania(
    ((dSalones ?? []) as { id: string; nombre: string; slug: string; colonia: string; portada_url: string | null }[])
      .filter((x) => coincide(x.nombre))
      .map((x) => ({ ...x, salonId: x.id })),
  ).slice(0, 6);
  const barberos = porCercania(
    ((dBarberos ?? []) as unknown as { id: string; nombre: string; foto_url: string | null; salon_id: string; salon: { nombre: string; slug: string; colonia: string } | null }[])
      .filter((x) => x.salon && coincide(x.nombre))
      .map((x) => ({ ...x, salonId: x.salon_id })),
  ).slice(0, 6);
  const hayPerfiles = salones.length + barberos.length > 0;

  const enlace = (cambios: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const final = { cabello: sp.cabello, servicio, q: q || undefined, ...cambios };
    Object.entries(final).forEach(([k, v]) => v && p.set(k, v));
    const cadena = p.toString();
    return cadena ? `/inicio?${cadena}` : "/inicio";
  };
  const items: ItemFeed[] = trabajos.map((t) => ({
    ...t,
    salonNombre: t.salon?.nombre,
    salonSlug: t.salon?.slug,
    distancia: t.distanciaKm != null ? textoDistancia(t.distanciaKm) : undefined,
    nivel: t.salon ? medallaTrabajo(medallaSalon(t.salon), t.medalla_cliente, t.confirmacion) : 0,
    productos: productosDe.get(t.id) ?? [],
    guardado: favoritos.has(t.id),
  }));

  return (
    <main className="pantalla ancha">
      <div className="contenido" style={{ gap: 14 }}>
        <div className="fila-separada">
          <Logo alto={30} className="logo-cabecera" />
          <PedirUbicacion activa={!!cerca} />
        </div>

        <div className="barra-busqueda">
        <form className="busqueda" role="search" action="/inicio">
          <Icono nombre="buscar" tamano={18} />
          <input name="q" defaultValue={q} placeholder="Barbería, barbero, fade, rizos…" aria-label="Buscar barberías, barberos o trabajos" autoComplete="off" enterKeyHint="search" />
          {q && (
            <Link href={enlace({ q: undefined })} className="busqueda-limpiar" aria-label="Borrar búsqueda">
              <Icono nombre="cerrar" tamano={16} />
            </Link>
          )}
        </form>
          <MenuCliente nombre={user ? nombreCorto(user.user_metadata) : null} />
        </div>


        <FeedDescubrir
          trabajos={items}
          categorias={CATEGORIAS.map((c) => ({ valor: c.valor, texto: c.texto }))}
          filtroInicial={filtro}
          servicioInicial={servicio}
          q={q}
          hayPerfiles={hayPerfiles}
        >
        {hayPerfiles && (
          <section aria-label="Barberías y barberos" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <ul className="lista-seguidos">
              {salones.map((x) => {
                const d = distanciaDe(x.id);
                return (
                  <li key={x.id}>
                    <Link href={`/b/${x.slug}`} className="seguido-enlace">
                      {x.portada_url ? (
                        <span className="avatar-foto cuadrada" style={{ width: 52, height: 52 }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={x.portada_url} alt="" />
                        </span>
                      ) : (
                        <span className="avatar avatar-sm cuadrada" style={{ width: 52, height: 52 }}>
                          <Espejo tamano={24} />
                        </span>
                      )}
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <strong>{x.nombre}</strong>
                        <span className="meta">Barbería · {x.colonia}{d != null ? ` · ${textoDistancia(d)}` : ""}</span>
                      </span>
                      <Icono nombre="siguiente" tamano={16} />
                    </Link>
                  </li>
                );
              })}
              {barberos.map((x) => {
                const d = distanciaDe(x.salon_id);
                return (
                  <li key={x.id}>
                    <Link href={`/b/${x.salon!.slug}/e/${x.id}`} className="seguido-enlace">
                      {x.foto_url ? (
                        <span className="avatar-foto" style={{ width: 52, height: 52 }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={x.foto_url} alt="" />
                        </span>
                      ) : (
                        <span className="avatar avatar-sm" style={{ width: 52, height: 52 }}>{x.nombre.charAt(0).toUpperCase()}</span>
                      )}
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <strong>{x.nombre}</strong>
                        <span className="meta">Barbero en {x.salon!.nombre}{d != null ? ` · ${textoDistancia(d)}` : ""}</span>
                      </span>
                      <Icono nombre="siguiente" tamano={16} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        </FeedDescubrir>
      </div>
      <BarraClienta activa="inicio" />
    </main>
  );
}
