import { months, pad, validDay, today, capitalize } from "./dates.mjs";

// Il contesto distingue la data di protocollo dall'appuntamento.
// Tutte le date restano disponibili per la verifica del docente.
const datesPattern = new RegExp(
  "\\b(?:(\\d{4})-(\\d{2})-(\\d{2})|(\\d{1,2})[./-](\\d{1,2})[./-](\\d{4}|\\d{2})|(\\d{1,2})[°º]?\\s+(" +
    months.join("|") +
    ")(?:\\s+(?:del\\s+)?(\\d{4}))?)\\b",
  "giu",
);
function inferDate(match, reference) {
  const [, y, m, d, dd, mm, yy, g, name, year] = match;
  const month = Number(m || mm || months.indexOf(name?.toLowerCase()) + 1);
  const guessedYear =
    Number(reference.slice(0, 4)) +
    (month < Number(reference.slice(5, 7)) - 5 ? 1 : 0);
  const value = [
    y || year || (yy?.length === 2 ? "20" + yy : yy) || guessedYear,
    pad(month),
    pad(d || dd || g),
  ].join("-");
  return validDay(value) ? { date: value, guessed: !y && !year && !yy } : null;
}
function candidates(text, reference) {
  const found = [];
  for (const match of text.matchAll(datesPattern)) {
    const info = inferDate(match, reference);
    if (!info) continue;
    const before = text.slice(0, match.index).split("\n").at(-1).slice(-95);
    const after = text
      .slice(match.index + match[0].length)
      .split("\n")[0]
      .slice(0, 80);
    let score = 0;
    if (
      /convocat|si (?:terrà|svolgerà|riuni)|in data|giorno|entro|(?:per|previst[ao]) (?:il|la)|data (?:evento|incontro)/i.test(
        before,
      )
    )
      score += 6;
    if (/\b(?:ore|alle|dalle|si terrà|si svolgerà)\b/i.test(after)) score += 3;
    if (
      /(?:protocollo|prot\.|pubblicazion|rimini,?|circolare (?:n\.? ?\d+ )?del|emess[ao] il|^data:)\s*$/i.test(
        before.trim(),
      )
    )
      score -= 5;
    found.push({ ...info, score, index: match.index, raw: match[0] });
  }
  return found.sort((a, b) => b.score - a.score);
}
const timePattern =
  /(?:\b(?:dalle|alle|ore|dall['’·]|dalla|da|dell['’·])\s*(?:ore\s*)?|\b)([01]?\d|2[0-3])(?:[:.]([0-5]\d))?\b/gi;
function times(text) {
  const values = [];
  for (const m of text.replace(datesPattern, " ").matchAll(timePattern)) {
    if (
      !m[2] &&
      !/[a-z]/i.test(m[0]) &&
      !(values.length === 1 && /[-–]\s*$/.test(m.input.slice(0, m.index)))
    )
      continue;
    if (
      !m[2] &&
      !/^(?:dalle?|alle|ore|dall|dell)/i.test(m[0]) &&
      !values.length
    )
      continue;
    values.push(pad(m[1]) + ":" + (m[2] || "00"));
    if (values.length === 2) break;
  }
  return values;
}
function getTitle(text, filename) {
  const subject = text.match(
    /(?:^|\n)\s*(?:oggetto|titolo|evento)\s*[:–-]\s*([^\n]+)/i,
  )?.[1];
  if (subject) return subject.trim().slice(0, 150);
  const type = text.match(
    /\b(?:collegio (?:dei )?docenti|consigli[oi] di classe|assemblea (?:di classe|d['’]istituto|di istituto)|riunione (?:di |del )?dipartimento|open day|uscita didattica|incontro (?:scuola.famiglia|con le famiglie)|corso di formazione|ricevimento (?:dei )?genitori|scrutini|visita guidata)\b/i,
  );
  if (type) return capitalize(type[0]);
  return filename
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .slice(0, 150);
}
function getPlace(text) {
  return (
    text.match(
      /(?:\b(?:luogo|sede|aula)\s*:\s*|\bpresso\s+(?:(?:il |la |lo |l['’·]))?|\bin\s+(?=(?:aula|palestra|laboratorio|biblioteca|sala)\b))([^\n,;.]{2,90})/i,
    )?.[1] || ""
  )
    .split(
      /\s+(?:il giorno|dalle|alle|per |si (?:terrà|svolgerà)|con la|del plesso)/i,
    )[0]
    .trim();
}
function category(s) {
  if (/scadenz|consegn|termine|iscrizion/i.test(s)) return "Scadenza";
  if (
    /collegio|assemblea|riunione|consiglio|incontro|dipartiment|scrutini/i.test(
      s,
    )
  )
    return "Riunione";
  if (/visita|uscita|corso|laboratorio|lezione|formazione/i.test(s))
    return "Didattica";
  return "Altro";
}
export function parseCircular(
  raw,
  filename = "Circolare",
  reference = today(),
  selected = "",
) {
  const text = raw
    .replace(/\r/g, "")
    .replace(/[\t \u00a0]+/g, " ")
    .replace(/\n +/g, "\n")
    .trim();
  const found = candidates(text, reference);
  const dates = [...new Set(found.map((f) => f.date))];
  const choice = found.find((f) => f.date === selected) || found[0];
  const date = choice?.date || "";
  const startAt = choice?.index ?? 0;
  const next = found
    .map((f) => f.index)
    .filter((n) => n > startAt)
    .sort((a, b) => a - b)[0];
  const nearby = text.slice(startAt, next ?? startAt + 380);
  const hours = times(nearby);
  const [start = "", end = ""] = hours.length ? hours : times(text);
  const title = getTitle(text, filename);
  const location = getPlace(nearby) || getPlace(text);
  const warnings = [];
  if (!date) warnings.push("Data non trovata. Inseriscila manualmente.");
  if (dates.length > 1)
    warnings.push("Ci sono più date. Seleziona quella dell’evento.");
  if (choice?.guessed)
    warnings.push("Anno non indicato. Verifica l’anno proposto.");
  if (!start)
    warnings.push("Orario assente. Inseriscilo o seleziona «Tutto il giorno».");
  else if (!end) warnings.push("Manca l’ora di fine.");
  return {
    event: {
      title,
      date,
      start,
      end,
      location,
      allDay: false,
      category: category(title),
      source: filename,
    },
    dates,
    warnings,
  };
}
