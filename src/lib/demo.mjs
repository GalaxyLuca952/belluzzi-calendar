import { plusDays } from "./dates.mjs";

// Dati esplicitamente dimostrativi, separati dal calendario reale.
export function samples(day) {
  const rows = [
    [
      -20,
      "Riunione di dipartimento",
      "14:30",
      "16:00",
      "Sala docenti",
      "Riunione",
    ],
    [
      -16,
      "Laboratorio di robotica",
      "09:00",
      "11:00",
      "Laboratorio 3",
      "Didattica",
    ],
    [-12, "Consegna dei progetti", "12:00", "13:00", "Aula 12", "Scadenza"],
    [-8, "Consiglio di classe", "15:00", "16:30", "Aula 5B", "Riunione"],
    [-6, "Orientamento in uscita", "10:00", "12:00", "Aula Magna", "Didattica"],
    [-2, "Assemblea di istituto", "09:00", "11:00", "Palestra", "Riunione"],
    [0, "Collegio docenti", "14:30", "16:30", "Aula Magna", "Riunione"],
    [0, "Consegna relazioni", "17:00", "18:00", "", "Scadenza"],
    [5, "Corso di sicurezza", "10:00", "12:00", "Laboratorio 2", "Didattica"],
    [
      7,
      "Riunione del gruppo PCTO",
      "15:30",
      "16:30",
      "Sala docenti",
      "Riunione",
    ],
    [
      12,
      "Laboratorio di informatica",
      "09:30",
      "11:30",
      "Laboratorio 1",
      "Didattica",
    ],
    [15, "Iscrizioni ai corsi", "12:00", "13:00", "", "Scadenza"],
  ];
  return rows.map(([n, title, start, end, location, category], i) => ({
    date: plusDays(day, n),
    id: "esempio-" + i,
    title,
    start,
    end,
    location,
    category,
    allDay: false,
    demo: true,
  }));
}
