export const months =
  "gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre".split(
    " ",
  );
export const categories = ["Riunione", "Didattica", "Scadenza", "Altro"];
export const pad = (n) => String(n).padStart(2, "0");
export const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const isoDay = (d) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
export const asDate = (s) => new Date(s + "T12:00:00");
export function today() {
  const values = Object.fromEntries(
    new Intl.DateTimeFormat("it-IT", {
      timeZone: "Europe/Rome",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return [values.year, values.month, values.day].join("-");
}
export function plusDays(day, n) {
  const d = asDate(day);
  d.setDate(d.getDate() + n);
  return isoDay(d);
}
export function firstOfMonth(day, offset = 0) {
  const d = asDate(day);
  return isoDay(new Date(d.getFullYear(), d.getMonth() + offset, 1));
}
export function monthGrid(day) {
  const first = firstOfMonth(day);
  const start = plusDays(first, -((asDate(first).getDay() + 6) % 7));
  const result = [];
  for (
    let date = start;
    date < firstOfMonth(day, 1) || result.length % 7;
    date = plusDays(date, 1)
  )
    result.push(date);
  return result;
}
export function prettyDay(day, year = true) {
  return asDate(day).toLocaleDateString("it-IT", {
    day: "numeric",
    month: "long",
    year: year ? "numeric" : undefined,
  });
}
export function validDay(day) {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && isoDay(asDate(day)) === day;
}
export function validateEvent(event) {
  if (!event.title.trim()) return "Inserisci il titolo dell’evento.";
  if (!validDay(event.date)) return "Scegli una data valida.";
  if (!event.allDay) {
    if (
      ![event.start, event.end].every((v) =>
        /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
      )
    )
      return "Completa l’orario di inizio e fine.";
    if (event.end <= event.start)
      return "L’ora di fine deve essere successiva all’inizio.";
  }
  return "";
}
export function duplicate(items, event) {
  return items.some(
    (e) =>
      e.id !== event.id &&
      e.date === event.date &&
      e.allDay === event.allDay &&
      (event.allDay || e.start === event.start) &&
      e.title.trim().toLowerCase() === event.title.trim().toLowerCase(),
  );
}
export const orderEvents = (a, b) =>
  (a.date + (a.allDay ? "" : a.start)).localeCompare(
    b.date + (b.allDay ? "" : b.start),
  );
