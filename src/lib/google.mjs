import { plusDays, categories } from "./dates.mjs";

export const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
export const calendarId =
  process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_ID || "primary";
const url =
  "https://www.googleapis.com/calendar/v3/calendars/" +
  encodeURIComponent(calendarId) +
  "/events";
const scope = "https://www.googleapis.com/auth/calendar.events";
const zone = "Europe/Rome";
export function connect() {
  return new Promise((resolve, reject) => {
    const auth = window.google?.accounts?.oauth2;
    if (!auth)
      return reject(
        new Error(
          "Accesso Google non disponibile. Controlla la rete e riprova.",
        ),
      );
    auth
      .initTokenClient({
        client_id: clientId,
        scope,
        callback: (r) =>
          r.access_token && auth.hasGrantedAllScopes(r, scope)
            ? resolve(r.access_token)
            : reject(new Error("Accesso al calendario non autorizzato.")),
        error_callback: () =>
          reject(
            new Error(
              "Accesso annullato. Consenti le finestre popup e riprova.",
            ),
          ),
      })
      .requestAccessToken();
  });
}
async function request(path, token, method = "GET", body = null, etag = null) {
  const res = await fetch(url + path, {
    method,
    headers: {
      Authorization: "Bearer " + token,
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(etag ? { "If-Match": etag } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });
  if (!res.ok) {
    const reason = {
      401: "Sessione scaduta. Ricollega Google nelle impostazioni.",
      403: "Controlla i permessi e l’attivazione della Calendar API.",
      404: "Calendario o evento non trovato.",
      412: "Evento aggiornato altrove. Ricarica il calendario.",
    };
    throw new Error(
      reason[res.status] || "Errore di Google Calendar (" + res.status + ").",
    );
  }
  return res.status === 204 ? null : res.json();
}
export function toGoogle(e) {
  const dt = (t) => ({ dateTime: e.date + "T" + t + ":00", timeZone: zone });
  return {
    summary: e.title,
    location: e.location,
    start: e.allDay ? { date: e.date } : dt(e.start),
    end: e.allDay ? { date: plusDays(e.date, 1) } : dt(e.end),
    extendedProperties: { private: { belluzzi: "v1", category: e.category } },
  };
}
function fromGoogle(item) {
  const meta = item.extendedProperties?.private || {};
  const date = item.start.date || item.start.dateTime.slice(0, 10);
  const allDay = !!item.start.date;
  return {
    id: item.id,
    title: item.summary || "Senza titolo",
    location: item.location || "",
    date,
    allDay,
    start: item.start.dateTime?.slice(11, 16) || "",
    end: item.end.dateTime?.slice(11, 16) || "",
    category: categories.includes(meta.category) ? meta.category : "Altro",
    etag: item.etag,
    readOnly:
      meta.belluzzi !== "v1" ||
      !!item.recurringEventId ||
      (allDay
        ? item.end.date !== plusDays(date, 1)
        : item.end.dateTime.slice(0, 10) !== date),
    google: true,
  };
}
export async function listGoogle(token, first, last) {
  // Margine di un giorno per la differenza tra UTC e l'ora di Roma.
  const args = new URLSearchParams({
    timeMin: plusDays(first, -1) + "T00:00:00Z",
    timeMax: plusDays(last, 2) + "T00:00:00Z",
    singleEvents: "true",
    timeZone: zone,
    maxResults: "250",
    orderBy: "startTime",
  });
  const result = [];
  let page;
  do {
    page = await request("?" + args, token);
    for (const item of page.items || []) {
      if (item.status === "cancelled" || !item.start || !item.end) continue;
      const e = fromGoogle(item);
      if (e.date >= first && e.date <= last) result.push(e);
    }
    if (page.nextPageToken) args.set("pageToken", page.nextPageToken);
  } while (page.nextPageToken);
  return result;
}
export async function writeGoogle(token, e) {
  if (e.readOnly) throw new Error("Evento in sola lettura.");
  return request(
    e.id ? "/" + encodeURIComponent(e.id) : "",
    token,
    e.id ? "PATCH" : "POST",
    toGoogle(e),
    e.etag,
  );
}
export function deleteGoogle(token, e) {
  if (!e.id || e.readOnly) throw new Error("Evento in sola lettura.");
  return request("/" + encodeURIComponent(e.id), token, "DELETE", null, e.etag);
}
