"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Cargador } from "./Cargador";

type Punto = { x: number; y: number };
const ZOOM_MAX = 4;

// Ajustar una foto antes de subirla, como en Instagram: se arrastra para
// acomodarla, se pellizca o se usa la barra para acercar, y se recorta.
export function AjustarFoto({
  archivo,
  forma,
  aspecto = 16 / 7,
  ladoSalida,
  onListo,
  onCancelar,
}: {
  archivo: File;
  forma: "circulo" | "portada";
  aspecto?: number;
  ladoSalida: number;
  onListo: (foto: Blob) => void;
  onCancelar: () => void;
}) {
  const escenario = useRef<HTMLDivElement>(null);
  const [fuente, setFuente] = useState<{ img: ImageBitmap | HTMLImageElement; url: string; w: number; h: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lado, setLado] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState<Punto>({ x: 0, y: 0 });
  const [preparando, setPreparando] = useState(false);
  const punteros = useRef(new Map<number, Punto>());
  const pellizco = useRef<{ distancia: number; zoom: number } | null>(null);

  // Cargar la foto respetando cómo se tomó (vertical u horizontal).
  useEffect(() => {
    let vivo = true;
    const url = URL.createObjectURL(archivo);
    (async () => {
      const bitmap = await createImageBitmap(archivo, { imageOrientation: "from-image" }).catch(() => null);
      if (bitmap) return vivo && setFuente({ img: bitmap, url, w: bitmap.width, h: bitmap.height });
      const img = new Image();
      img.onload = () => vivo && setFuente({ img, url, w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => vivo && setError("No pudimos abrir esa foto. Prueba con otra.");
      img.src = url;
    })();
    return () => {
      vivo = false;
      URL.revokeObjectURL(url);
    };
  }, [archivo]);

  const cancelar = useRef(onCancelar);
  cancelar.current = onCancelar;
  useEffect(() => {
    const medir = () => setLado(escenario.current?.clientWidth ?? 0);
    medir();
    window.addEventListener("resize", medir);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && cancelar.current();
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("resize", medir);
      window.removeEventListener("keydown", tecla);
      document.body.style.overflow = antes;
    };
  }, []);

  // Marco de recorte dentro del escenario cuadrado.
  const marcoW = forma === "circulo" ? lado * 0.84 : lado * 0.94;
  const marcoH = forma === "circulo" ? marcoW : marcoW / aspecto;
  const base = fuente ? Math.max(marcoW / fuente.w, marcoH / fuente.h) : 1;
  const escala = base * zoom;
  const iw = (fuente?.w ?? 0) * escala;
  const ih = (fuente?.h ?? 0) * escala;

  // La foto siempre cubre todo el marco: no quedan huecos.
  const limitar = useCallback(
    (p: Punto, z = zoom): Punto => {
      if (!fuente) return p;
      const s = base * z;
      const mx = Math.max(0, (fuente.w * s - marcoW) / 2);
      const my = Math.max(0, (fuente.h * s - marcoH) / 2);
      return { x: Math.min(mx, Math.max(-mx, p.x)), y: Math.min(my, Math.max(-my, p.y)) };
    },
    [fuente, base, marcoW, marcoH, zoom],
  );

  const cambiarZoom = (z: number) => {
    const nuevo = Math.min(ZOOM_MAX, Math.max(1, z));
    setZoom(nuevo);
    setPos((p) => limitar({ x: (p.x * nuevo) / zoom, y: (p.y * nuevo) / zoom }, nuevo));
  };

  const bajar = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punteros.current.size === 2) {
      const [a, b] = [...punteros.current.values()];
      pellizco.current = { distancia: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  };
  const mover = (e: React.PointerEvent) => {
    const antes = punteros.current.get(e.pointerId);
    if (!antes) return;
    const ahora = { x: e.clientX, y: e.clientY };
    punteros.current.set(e.pointerId, ahora);
    if (punteros.current.size >= 2 && pellizco.current) {
      const [a, b] = [...punteros.current.values()];
      cambiarZoom((pellizco.current.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / pellizco.current.distancia);
    } else if (punteros.current.size === 1) {
      setPos((p) => limitar({ x: p.x + ahora.x - antes.x, y: p.y + ahora.y - antes.y }));
    }
  };
  const soltar = (e: React.PointerEvent) => {
    punteros.current.delete(e.pointerId);
    if (punteros.current.size < 2) pellizco.current = null;
  };
  const rueda = (e: React.WheelEvent) => cambiarZoom(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08));

  const listo = async () => {
    if (!fuente) return;
    setPreparando(true);
    const izqImagen = lado / 2 + pos.x - iw / 2;
    const arribaImagen = lado / 2 + pos.y - ih / 2;
    const sx = ((lado - marcoW) / 2 - izqImagen) / escala;
    const sy = ((lado - marcoH) / 2 - arribaImagen) / escala;
    const sw = marcoW / escala;
    const sh = marcoH / escala;
    const salidaW = Math.round(Math.min(ladoSalida, sw));
    const salidaH = Math.round(salidaW / (marcoW / marcoH));
    const lienzo = document.createElement("canvas");
    lienzo.width = salidaW;
    lienzo.height = salidaH;
    const ctx = lienzo.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(fuente.img, sx, sy, sw, sh, 0, 0, salidaW, salidaH);
    lienzo.toBlob(
      (b) => {
        setPreparando(false);
        if (b) onListo(b);
        else setError("No pudimos preparar la foto. Intenta de nuevo.");
      },
      "image/jpeg",
      0.86,
    );
  };

  return createPortal(
    <div className="ajustar-foto" role="dialog" aria-modal="true" aria-labelledby="ajustar-titulo">
      <div className="ajustar-barra">
        <button type="button" onClick={onCancelar}>
          Cancelar
        </button>
        <strong id="ajustar-titulo">Ajustar foto</strong>
        <button type="button" className="listo" onClick={listo} disabled={!fuente || preparando}>
          {preparando ? "Listo…" : "Listo"}
        </button>
      </div>

      <div
        ref={escenario}
        className="ajustar-escenario"
        onPointerDown={bajar}
        onPointerMove={mover}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onWheel={rueda}
      >
        {fuente && lado > 0 && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={fuente.url}
            alt=""
            draggable={false}
            style={{ width: iw, height: ih, transform: `translate(${lado / 2 + pos.x - iw / 2}px, ${lado / 2 + pos.y - ih / 2}px)` }}
          />
        )}
        {lado > 0 && (
          <span
            className={`ajustar-marco${forma === "circulo" ? " circulo" : ""}`}
            style={{ width: marcoW, height: marcoH, left: (lado - marcoW) / 2, top: (lado - marcoH) / 2 }}
            aria-hidden="true"
          />
        )}
        {!fuente && !error && (
          <span className="ajustar-cargando" style={{ ["--ink" as string]: "#FBF7F2", ["--accent" as string]: "#F29466" }}>
            <Cargador tamano={72} etiqueta="Abriendo foto" />
          </span>
        )}
      </div>

      <div className="ajustar-pie">
        {error ? (
          <p className="aviso aviso-error" role="alert" style={{ margin: 0 }}>{error}</p>
        ) : (
          <>
            <label className="ajustar-zoom">
              <span aria-hidden="true">−</span>
              <input type="range" min={1} max={ZOOM_MAX} step={0.01} value={zoom} onChange={(e) => cambiarZoom(Number(e.target.value))} aria-label="Acercar o alejar" />
              <span aria-hidden="true">+</span>
            </label>
            <p>Arrastra para acomodarla. Pellizca o usa la barra para acercar.</p>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
