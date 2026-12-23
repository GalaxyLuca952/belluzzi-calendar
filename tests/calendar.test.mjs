import test from "node:test";
import assert from "node:assert/strict";
import { parseCircular } from "../src/lib/parser.mjs";
import {
  validDay,
  validateEvent,
  monthGrid,
  plusDays,
  duplicate,
} from "../src/lib/dates.mjs";
import { calendarFile, googleDraft } from "../src/lib/export.mjs";
import {
  toGoogle,
  writeGoogle,
  deleteGoogle,
  listGoogle,
} from "../src/lib/google.mjs";

const raw =
  "Circolare del 12 gennaio 2027. Il collegio docenti è convocato per il 18 gennaio 2027, dalle ore 14:30 alle ore 16:00 presso l’Aula Magna.";
const e = {
  title: "Collegio docenti",
  location: "Aula Magna",
  date: "2027-01-18",
  start: "14:30",
  end: "16:00",
  category: "Riunione",
  source: "Circolare",
  allDay: false,
};
test("La data di convocazione viene prima di quella di pubblicazione", () => {
  const parsed = parseCircular(raw);
  assert.deepEqual(parsed.event, e);
  assert.deepEqual(parsed.dates, ["2027-01-18", "2027-01-12"]);
  assert.ok(parsed.warnings.length);
});
test("Giorno/mese/anno, ore con punti e luogo", () => {
  const { event } = parseCircular(
    "Oggetto: Laboratorio di robotica\nIl giorno 22/01/2027 dalle 09.00 alle 11.30 presso il Laboratorio 3.",
  );
  assert.deepEqual(
    [
      event.title,
      event.date,
      event.start,
      event.end,
      event.location,
      event.category,
    ],
    [
      "Laboratorio di robotica",
      "2027-01-22",
      "09:00",
      "11:30",
      "Laboratorio 3",
      "Didattica",
    ],
  );
});
test("Due incontri nella stessa circolare e selezione del secondo", () => {
  const text =
    "10-01-27 ore 9:00-11:00 in Aula A\n2027-01-11 ore 13:15-14:15 in Aula B";
  const { event } = parseCircular(text, "Prova", "2026-12-23", "2027-01-11");
  assert.deepEqual(
    [event.date, event.start, event.end, event.location],
    ["2027-01-11", "13:15", "14:15", "Aula B"],
  );
});
test("Anno dedotto con avviso al cambio di anno", () => {
  const result = parseCircular(
    "Riunione il 3 gennaio dalle 9 alle 11",
    "Prova",
    "2026-12-23",
  );
  assert.equal(result.event.date, "2027-01-03");
  assert.ok(result.warnings.some((w) => w.startsWith("Anno")));
  assert.equal(result.event.start, "09:00");
});
test("Date impossibili, dati mancanti e durata negativa", () => {
  assert.equal(parseCircular("Assemblea 31/02/2027").event.date, "");
  assert.equal(parseCircular("Nessuna data").event.start, "");
  assert.ok(validateEvent({ ...e, end: "12:00" }));
  assert.ok(validateEvent({ ...e, title: " " }));
  assert.equal(validateEvent(e), "");
});
test("Giorni validi, anno bisestile e griglia a settimane complete", () => {
  assert.ok(validDay("2028-02-29"));
  assert.ok(!validDay("2027-02-29"));
  assert.equal(plusDays("2026-12-31", 1), "2027-01-01");
  const grid = monthGrid("2026-12-15");
  assert.equal(grid[0], "2026-11-30");
  assert.equal(grid.at(-1), "2027-01-03");
});
test("Non duplica un evento già salvato e ne permette la modifica", () => {
  assert.ok(duplicate([{ ...e, id: "a" }], e));
  assert.ok(!duplicate([{ ...e, id: "a" }], { ...e, id: "a" }));
});
test("Esportazione .ics e copia Google, incluso tutto il giorno", () => {
  const ics = calendarFile({
    ...e,
    id: "test",
    location: "Roma, Via 1;\nAula",
  });
  assert.ok(ics.includes("DTSTART;TZID=Europe/Rome:20270118T143000"));
  assert.ok(ics.includes("Roma\\, Via 1\\;\\nAula"));
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  assert.equal(
    new URL(googleDraft({ ...e, allDay: true })).searchParams.get("dates"),
    "20270118/20270119",
  );
});
test("Invio a Google dei soli dati necessari, fine esclusiva per eventi giornalieri", () => {
  assert.equal(toGoogle(e).start.timeZone, "Europe/Rome");
  assert.equal(toGoogle({ ...e, allDay: true }).end.date, "2027-01-19");
  assert.equal(toGoogle(e).source, undefined);
});
test("API simulata con lettura, creazione, modifica con etag e cancellazione", async (t) => {
  const methods = [];
  t.mock.method(globalThis, "fetch", async (url, params) => {
    methods.push(params.method);
    assert.equal(params.headers.Authorization, "Bearer TEST");
    if (params.method === "GET")
      return Response.json({
        items: [{ ...toGoogle(e), id: "xyz", etag: "v1" }],
      });
    if (params.method !== "POST")
      assert.equal(params.headers["If-Match"], "v1");
    return params.method === "DELETE"
      ? new Response(null, { status: 204 })
      : Response.json({ id: "xyz" });
  });
  const result = await listGoogle("TEST", "2027-01-01", "2027-01-31");
  assert.equal(result[0].readOnly, false);
  await writeGoogle("TEST", e);
  await writeGoogle("TEST", result[0]);
  await deleteGoogle("TEST", result[0]);
  assert.deepEqual(methods, ["GET", "POST", "PATCH", "DELETE"]);
});
