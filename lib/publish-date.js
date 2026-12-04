// Fecha y hora de publicación en hora de España, en texto ya formateado.
// Se calcula en el servidor para que el HTML no cambie al hidratar en el navegador.

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

function madridParts(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return null;
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Madrid", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date).map(({ type, value: part }) => [type, part]));
  return { day: Number(parts.day), month: Number(parts.month), year: parts.year, time: `${parts.hour}:${parts.minute}` };
}

// "4 de diciembre de 2026, 10:35"
export function formatPublished(value) {
  const parts = madridParts(value);
  return parts ? `${parts.day} de ${MONTHS[parts.month - 1]} de ${parts.year}, ${parts.time}` : null;
}

// "4 dic 2026, 10:35" (para tarjetas)
export function formatPublishedShort(value) {
  const parts = madridParts(value);
  return parts ? `${parts.day} ${MONTHS[parts.month - 1].slice(0, 3)} ${parts.year}, ${parts.time}` : null;
}
