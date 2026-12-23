"use client";
import { useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { FileText, ArrowRight, Cloud, HardDrive, Search } from "lucide-react";
import { useWorkspace } from "./Workspace";
import ImportBox from "./ImportBox";
import { EventList } from "./CalendarView";
import { clientId, calendarId, connect } from "@/lib/google.mjs";
import { prettyDay } from "@/lib/dates.mjs";

function DocumentList({ items }) {
  const { openDocument } = useWorkspace();
  return (
    <div>
      {items.map((doc) => (
        <button
          key={doc.id}
          className="eventLine doc"
          onClick={() => openDocument(doc)}
        >
          <FileText />
          <span className="details">
            <b>{doc.name}</b>
            <span>{doc.text.slice(0, 120)}</span>
          </span>
          <ArrowRight />
        </button>
      ))}
      {!items.length && (
        <p className="empty">Nessuna circolare in questa sessione.</p>
      )}
    </div>
  );
}
export function Circulars() {
  const { documents, clearDocuments } = useWorkspace();
  return (
    <>
      <div className="heading">
        <div>
          <h1>Circolari</h1>
          <p>Carica un documento e verifica i dati prima del salvataggio.</p>
        </div>
      </div>
      <div className="dashboard">
        <div className="card section">
          <div className="row">
            <h2>Documenti della sessione</h2>
            {!!documents.length && (
              <button className="textBtn" onClick={clearDocuments}>
                Svuota elenco
              </button>
            )}
          </div>
          <DocumentList items={documents} />
          <p className="muted">
            Solo gli ultimi 15 documenti restano in memoria. Ricaricando la
            pagina si svuota l’elenco, gli eventi salvati restano disponibili.
          </p>
        </div>
        <aside>
          <ImportBox />
          <div className="card section">
            <h2>File per la prova</h2>
            <p>
              Scarica una circolare di esempio e prova a importarla. I dati sono
              fittizi.
            </p>
            {["Collegio-docenti.pdf", "Laboratorio.docx", "Riunione.png"].map(
              (f) => (
                <a className="sample" key={f} href={"/esempi/" + f} download>
                  <FileText />
                  {f}
                </a>
              ),
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
export function SearchPage() {
  const { events, documents, online, day } = useWorkspace();
  const [query, setQuery] = useState("");
  const q = query.toLowerCase().trim();
  return (
    <div className="narrow">
      <div className="heading">
        <div>
          <h1>Ricerca</h1>
          <p>
            {online
              ? "Eventi del mese di " +
                prettyDay(day).split(" ").slice(1).join(" ")
              : "Eventi locali"}{" "}
            e circolari della sessione
          </p>
        </div>
      </div>
      <div className="card section">
        <label className="searchbox">
          <Search />
          <input
            type="search"
            aria-label="Cerca"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Titolo, luogo o testo della circolare"
          />
        </label>
        <h2>Eventi</h2>
        <EventList
          items={events.filter((e) =>
            [e.title, e.category, e.location, e.date, e.source]
              .join(" ")
              .toLowerCase()
              .includes(q),
          )}
          empty="Nessun evento trovato."
        />
        <h2>Circolari</h2>
        <DocumentList
          items={documents.filter((d) =>
            (d.name + " " + d.text).toLowerCase().includes(q),
          )}
        />
      </div>
    </div>
  );
}
export function Settings() {
  const { online, changeAccount, notify, examples, toggleExamples, sync } =
    useWorkspace();
  const [busy, setBusy] = useState(false);
  async function login() {
    setBusy(true);
    try {
      changeAccount(await connect());
    } catch (e) {
      notify(e.message, true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="narrow">
      <div className="heading">
        <div>
          <h1>Impostazioni</h1>
          <p>Scegli dove salvare gli appuntamenti.</p>
        </div>
      </div>
      <div className="card section">
        <h2>
          <HardDrive /> Calendario locale
        </h2>
        <p>
          Gli eventi restano nel browser di questo dispositivo. Puoi esportare
          ogni appuntamento in formato .ics per importarlo in un altro
          calendario.
        </p>
        {!online && (
          <button
            className="switch"
            role="switch"
            aria-checked={examples}
            onClick={toggleExamples}
          >
            <span />
            Dati di esempio
          </button>
        )}
        <hr />
        <h2>
          <Cloud /> Google Calendar
        </h2>
        <p>
          Quando colleghi Google, i nuovi eventi vengono salvati sul calendario
          autorizzato. Gli eventi locali restano separati. Per modificarli torna
          alla modalità locale.
        </p>
        <p>
          Si inviano titolo, data, orari, luogo e categoria. Il file originale
          resta sul dispositivo. La connessione termina quando ricarichi la
          pagina o scade il permesso.
        </p>
        {!clientId ? (
          <div className="alert">
            Google non configurato. Per collegarlo, imposta
            NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.local come indicato nel README
            e riavvia l’app.
          </div>
        ) : (
          <>
            <Script
              src="https://accounts.google.com/gsi/client"
              strategy="afterInteractive"
            />
            <p>
              Destinazione:{" "}
              {calendarId === "primary" ? "calendario principale" : calendarId}
            </p>
            {sync && <div className="alert">{sync}</div>}
            <button
              className="primary"
              disabled={busy}
              onClick={() => (online ? changeAccount("") : login())}
            >
              {online
                ? "Torna al calendario locale"
                : busy
                  ? "Accesso…"
                  : "Collega Google Calendar"}
            </button>
          </>
        )}
        <hr />
        <Link className="textBtn" href="/calendario">
          Torna al calendario <ArrowRight />
        </Link>
      </div>
    </div>
  );
}
