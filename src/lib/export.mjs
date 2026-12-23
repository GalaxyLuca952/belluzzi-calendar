import { plusDays } from "./dates.mjs";
const escapeField = (s) =>
  s
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n|\r/g, "\\n")
    .replace(/([,;])/g, "\\$1");
function fold(line) {
  let out = "",
    len = 0;
  for (const char of line) {
    const size = new TextEncoder().encode(char).length;
    if (len + size > 75) {
      out += "\r\n ";
      len = 1;
    }
    out += char;
    len += size;
  }
  return out;
}
export function calendarFile(e) {
  const day = (d) => d.replaceAll("-", "");
  const timed = (t) =>
    ";TZID=Europe/Rome:" + day(e.date) + "T" + t.replace(":", "") + "00";
  const start = e.allDay ? ";VALUE=DATE:" + day(e.date) : timed(e.start);
  const end = e.allDay
    ? ";VALUE=DATE:" + day(plusDays(e.date, 1))
    : timed(e.end);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Belluzzi//Calendar//IT",
    "BEGIN:VEVENT",
    "UID:" + escapeField(e.id) + "@belluzzi.local",
    "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d{3}/g, ""),
    "DTSTART" + start,
    "DTEND" + end,
    "SUMMARY:" + escapeField(e.title),
    "LOCATION:" + escapeField(e.location),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
export function downloadEvent(e) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([calendarFile(e)], { type: "text/calendar;charset=utf-8" }),
  );
  a.download = "Belluzzi-" + e.date + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

// Collegamento manuale: il salvataggio avviene solo premendo Salva su Google.
export function googleDraft(e) {
  const day = (d) => d.replaceAll("-", "");
  const time = (t) => day(e.date) + "T" + t.replace(":", "") + "00";
  const dates = e.allDay
    ? day(e.date) + "/" + day(plusDays(e.date, 1))
    : time(e.start) + "/" + time(e.end);
  const fields = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    location: e.location,
    dates,
    ctz: "Europe/Rome",
  });
  return "https://calendar.google.com/calendar/render?" + fields;
}
