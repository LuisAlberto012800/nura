// Archivo de calendario (.ics) para "Agregar al calendario" después de reservar.
// No lee la base de datos: arma el evento con lo que trae el enlace.
export const dynamic = "force-dynamic";

const limpiar = (t: string, max: number) => t.replace(/[\r\n]+/g, " ").replace(/([,;\\])/g, "\\$1").slice(0, max);
const utc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function GET(req: Request) {
  const u = new URL(req.url);
  const inicio = new Date(u.searchParams.get("i") ?? "");
  const minutos = Math.min(600, Math.max(15, Number(u.searchParams.get("m")) || 60));
  if (Number.isNaN(inicio.getTime())) return new Response("Fecha inválida", { status: 400 });
  const fin = new Date(inicio.getTime() + minutos * 60_000);
  const titulo = limpiar(u.searchParams.get("t") ?? "Cita", 120);
  const lugar = limpiar(u.searchParams.get("l") ?? "", 200);
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nura//Reservas//ES",
    "BEGIN:VEVENT",
    `UID:${utc(inicio)}-${Math.random().toString(36).slice(2)}@nura`,
    `DTSTAMP:${utc(new Date())}`,
    `DTSTART:${utc(inicio)}`,
    `DTEND:${utc(fin)}`,
    `SUMMARY:${titulo}`,
    lugar ? `LOCATION:${lugar}` : "",
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${titulo}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
  return new Response(ics, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="cita-nura.ics"' },
  });
}
