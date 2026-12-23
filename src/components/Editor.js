"use client";
import { useEffect, useRef, useState } from "react";
import {
  X,
  Trash2,
  Download,
  Check,
  FileText,
  ExternalLink,
} from "lucide-react";
import { useWorkspace } from "./Workspace";
import { categories, prettyDay } from "@/lib/dates.mjs";
import { parseCircular } from "@/lib/parser.mjs";
import { downloadEvent, googleDraft } from "@/lib/export.mjs";

export default function Editor({ event, doc, dates = [], warnings = [] }) {
  const { save, remove, online, close } = useWorkspace();
  const dialog = useRef(null);
  const [form, setForm] = useState(event);
  const [reading, setReading] = useState({ dates, warnings });
  const [raw, setRaw] = useState(doc?.text || "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [verified, setVerified] = useState(false);
  const needsDate = reading.dates.length > 1 && !verified;
  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError("");
  };
  function field(key) {
    return {
      value: form[key],
      onChange: (e) => {
        set(key, e.target.value);
        if (key === "date") setVerified(true);
      },
    };
  }
  function reparse(date) {
    const proposal = parseCircular(raw, doc.name, undefined, date);
    setForm(proposal.event);
    setReading(proposal);
    setVerified(!!date);
    setError("");
  }
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  async function submit(e) {
    e.preventDefault();
    if (pending || form.readOnly) return;
    if (needsDate) {
      setError(
        "Conferma una delle date proposte oppure modifica il campo Data.",
      );
      return;
    }
    setPending(true);
    try {
      if (confirm) await remove(event);
      else await save(form);
    } catch (err) {
      setError(err.message);
      setPending(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) close();
      }}
      aria-labelledby="modalTitle"
    >
      <form onSubmit={submit}>
        <div className="row">
          <h2 id="modalTitle">
            {doc
              ? "Verifica evento"
              : event.readOnly
                ? "Dettagli evento"
                : event.id
                  ? "Modifica evento"
                  : "Nuovo evento"}
          </h2>
          <button
            type="button"
            className="square"
            aria-label="Chiudi"
            onClick={close}
            disabled={pending}
          >
            <X />
          </button>
        </div>
        {doc && (
          <div className="review">
            <div className="filename">
              <FileText />
              {doc.name}
            </div>
            {doc.scanned && (
              <p>
                Riconoscimento sperimentale. Controlla il testo e correggi
                eventuali errori.
              </p>
            )}
            <details open={!!doc.scanned}>
              <summary>Testo estratto</summary>
              <textarea
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
                aria-label="Testo estratto"
              />
              <button
                className="textBtn"
                type="button"
                onClick={() => reparse("")}
              >
                Rianalizza testo
              </button>
            </details>
            {reading.warnings.map((w) => (
              <p key={w}>{w}</p>
            ))}
            {reading.dates.length > 1 && (
              <div className="dates">
                {reading.dates.map((d) => (
                  <button
                    type="button"
                    key={d}
                    aria-pressed={d === form.date && verified}
                    className="secondary"
                    onClick={() => reparse(d)}
                  >
                    {prettyDay(d)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {event.demo && (
          <p className="alert">
            Evento di esempio. Le modifiche ne salveranno una copia nel
            calendario locale.
          </p>
        )}
        {event.readOnly && (
          <p className="alert">
            Questo evento è in sola lettura. Puoi modificarlo da Google
            Calendar.
          </p>
        )}
        {confirm ? (
          <p className="alert">
            Eliminare «{event.title}» dal calendario{" "}
            {online ? "Google" : "locale"}?
          </p>
        ) : (
          <fieldset disabled={pending || event.readOnly}>
            <label>
              Titolo
              <input
                type="text"
                required
                maxLength={150}
                {...field("title")}
                placeholder="Es. Consiglio di classe"
              />
            </label>
            <div className="fields">
              <label>
                Data
                <input
                  type="date"
                  min="1900-01-01"
                  max="2099-12-31"
                  required
                  {...field("date")}
                />
              </label>
              <label>
                Categoria
                <select {...field("category")}>
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={form.allDay}
                onChange={(e) => set("allDay", e.target.checked)}
              />
              Tutto il giorno
            </label>
            {!form.allDay && (
              <div className="fields">
                <label>
                  Inizio
                  <input type="time" required {...field("start")} />
                </label>
                <label>
                  Fine
                  <input type="time" required {...field("end")} />
                </label>
              </div>
            )}
            <label>
              Luogo
              <input
                maxLength={160}
                {...field("location")}
                placeholder="Aula o sede (facoltativo)"
              />
            </label>
          </fieldset>
        )}
        <p className="muted">
          {online ? "Google Calendar" : "Calendario locale"} · Ora di Roma
        </p>
        {event.id && !event.demo && !online && !confirm && (
          <p className="draft">
            <a
              className="textBtn"
              target="_blank"
              rel="noopener noreferrer"
              href={googleDraft(event)}
            >
              Apri una copia in Google Calendar <ExternalLink />
            </a>
            <small>Usa i dati già salvati. Conferma la copia su Google.</small>
          </p>
        )}
        {error && (
          <p role="alert" className="alert danger">
            {error}
          </p>
        )}
        <div className="editorActions">
          {event.id && !event.readOnly && !confirm && (
            <>
              <button
                type="button"
                className="square red"
                disabled={pending}
                onClick={() => setConfirm(true)}
                aria-label="Elimina evento"
                title="Elimina"
              >
                <Trash2 />
              </button>
              <button
                type="button"
                className="textBtn"
                onClick={() => downloadEvent(event)}
              >
                <Download />
                .ics
              </button>
            </>
          )}
          <button
            className="secondary"
            disabled={pending}
            type="button"
            onClick={() => (confirm ? setConfirm(false) : close())}
          >
            {event.readOnly ? "Chiudi" : "Annulla"}
          </button>
          {!event.readOnly && (
            <button
              disabled={pending}
              className={confirm ? "primary redBg" : "primary"}
              type="submit"
            >
              {pending ? (
                "Attendi…"
              ) : confirm ? (
                "Elimina"
              ) : (
                <>
                  <Check />
                  {event.id
                    ? "Salva modifiche"
                    : online
                      ? "Salva su Google"
                      : "Salva evento"}
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
