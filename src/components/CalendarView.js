"use client";
import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarDays,
  List,
  MapPin,
  ArrowRight,
  RefreshCw,
  CalendarPlus,
  ListFilter,
} from "lucide-react";
import {
  asDate,
  firstOfMonth,
  monthGrid,
  months,
  prettyDay,
  capitalize,
  categories,
  plusDays,
  today,
} from "@/lib/dates.mjs";
import { useWorkspace } from "./Workspace";
import ImportBox from "./ImportBox";

export function EventList({ items, empty = "Nessun evento in programma." }) {
  const { edit } = useWorkspace();
  return (
    <div className="eventList">
      {items.map((e) => (
        <button
          type="button"
          className="eventLine"
          data-category={e.category}
          key={e.id}
          onClick={() => edit(e)}
        >
          <span className="dateMark">
            <strong>{Number(e.date.slice(-2))}</strong>
            {months[asDate(e.date).getMonth()].slice(0, 3)}
          </span>
          <span className="details">
            <b>{e.title}</b>
            <span>
              {e.allDay ? "Tutto il giorno" : e.start + " – " + e.end}
              {e.location && (
                <>
                  <MapPin size={13} />
                  {e.location}
                </>
              )}
            </span>
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
      {!items.length && <p className="empty">{empty}</p>}
    </div>
  );
}
export default function CalendarView() {
  const {
    day,
    setDay,
    current,
    events,
    edit,
    examples,
    toggleExamples,
    online,
    sync,
    refresh,
  } = useWorkspace();
  const [view, setView] = useState("Mese");
  const [filter, setFilter] = useState("");
  const [picked, setPicked] = useState(false);
  const [all, setAll] = useState(false);
  const grid = monthGrid(day);
  const chosen = asDate(day);
  const first = firstOfMonth(day);
  const name =
    capitalize(months[chosen.getMonth()]) + " " + chosen.getFullYear();
  const filtered = events.filter((e) => !filter || e.category === filter);
  const onDate = (date) => filtered.filter((e) => e.date === date);
  const shown = filtered.filter((e) => e.date.startsWith(day.slice(0, 7)));
  const upcoming = picked ? onDate(day) : filtered.filter((e) => e.date >= day);
  function choose(date, pick = true) {
    setDay(date);
    setPicked(pick);
    setAll(false);
  }
  function shift(n) {
    choose(
      view === "Giorno" ? plusDays(day, n) : firstOfMonth(day, n),
      view === "Giorno",
    );
  }
  const header = view === "Giorno" ? prettyDay(day) : name;
  return (
    <>
      <div className="heading">
        <div>
          <h1>Calendario scolastico</h1>
          <p>Istituto Belluzzi da Vinci</p>
        </div>
        <div className="actions">
          {online ? (
            <button className="secondary" onClick={refresh}>
              <RefreshCw />
              Aggiorna
            </button>
          ) : (
            <button
              role="switch"
              aria-checked={examples}
              className="switch"
              onClick={toggleExamples}
            >
              <span />
              Dati di esempio
            </button>
          )}
          <button className="primary" onClick={() => edit()}>
            <Plus />
            Nuovo evento
          </button>
        </div>
      </div>
      {online && sync && (
        <p className="alert" role="status">
          {sync}
        </p>
      )}
      <div className="dashboard">
        <section className="card calendar">
          <div className="toolbar">
            <div className="monthNav">
              <button
                className="square"
                aria-label="Precedente"
                onClick={() => shift(-1)}
              >
                <ChevronLeft />
              </button>
              <h2 aria-live="polite">{header}</h2>
              <button
                className="square"
                aria-label="Successivo"
                onClick={() => shift(1)}
              >
                <ChevronRight />
              </button>
            </div>
            <button
              className="secondary today"
              onClick={() => choose(today(), false)}
            >
              Oggi
            </button>
            <div className="tabs">
              {["Mese", "Giorno", "Agenda"].map((v) => (
                <button
                  key={v}
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                >
                  {v === "Mese" ? (
                    <CalendarDays />
                  ) : v === "Agenda" ? (
                    <List />
                  ) : null}
                  {v}
                </button>
              ))}
            </div>
          </div>
          {view === "Mese" ? (
            <div className="month">
              {["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"].map((d) => (
                <div key={d} className="weekday">
                  {d}
                </div>
              ))}
              {grid.map((date) => {
                const list = onDate(date);
                return (
                  <div
                    className={
                      "day " +
                      (date.slice(0, 7) !== first.slice(0, 7)
                        ? "outside "
                        : "") +
                      (day === date ? "chosen " : "") +
                      (current === date ? "now" : "")
                    }
                    key={date}
                  >
                    <button
                      className="pickDay"
                      aria-label={prettyDay(date)}
                      aria-pressed={day === date}
                      onClick={() => {
                        choose(date);
                        if (matchMedia("(max-width: 760px)").matches)
                          setView("Giorno");
                      }}
                    >
                      <span>{Number(date.slice(-2))}</span>
                    </button>
                    <div className="chips">
                      {list.slice(0, 2).map((event) => (
                        <button
                          className="chip"
                          data-category={event.category}
                          key={event.id}
                          aria-label={event.title}
                          title={event.title}
                          onClick={() => edit(event)}
                        >
                          <span>{event.title}</span>
                          <small>
                            {event.allDay ? "Tutto il giorno" : event.start}
                          </small>
                        </button>
                      ))}
                      {list.length > 2 && (
                        <button
                          className="more"
                          onClick={() => {
                            choose(date);
                            setView("Giorno");
                          }}
                        >
                          +{list.length - 2} altri
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="agenda">
              <EventList
                items={view === "Giorno" ? onDate(day) : shown}
                empty="Nessun evento per questo periodo."
              />
              <button className="textBtn" onClick={() => edit()}>
                <CalendarPlus />
                Aggiungi evento per il {prettyDay(day, false)}
              </button>
            </div>
          )}
          <div className="legend">
            {categories.map((c) => (
              <button
                data-category={c}
                aria-pressed={filter === c}
                key={c}
                onClick={() => setFilter(c === filter ? "" : c)}
              >
                <i />
                {c}
              </button>
            ))}
            {filter && (
              <button onClick={() => setFilter("")}>
                <ListFilter />
                Tutti
              </button>
            )}
          </div>
        </section>
        <aside>
          <ImportBox />
          <section className="card upcoming">
            <div className="row">
              <h2>{picked ? prettyDay(day, false) : "In programma"}</h2>
              {picked && (
                <button onClick={() => setPicked(false)} className="textBtn">
                  Prossimi
                </button>
              )}
            </div>
            <EventList items={upcoming.slice(0, all ? undefined : 3)} />
            {upcoming.length > 3 && (
              <button className="textBtn" onClick={() => setAll(!all)}>
                {all ? "Mostra meno" : "Mostra tutti e " + upcoming.length}
                <ArrowRight />
              </button>
            )}
            {picked && (
              <button className="textBtn" onClick={() => edit()}>
                <Plus />
                Aggiungi evento
              </button>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
