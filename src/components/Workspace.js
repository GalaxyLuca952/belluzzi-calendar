"use client";
import { createContext, useContext, useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { CheckCircle2, X, AlertCircle } from "lucide-react";
import Navbar from "./Navbar";
import Editor from "./Editor";
import {
  today,
  monthGrid,
  orderEvents,
  duplicate,
  validateEvent,
} from "@/lib/dates.mjs";
import { samples } from "@/lib/demo.mjs";
import { listGoogle, writeGoogle, deleteGoogle } from "@/lib/google.mjs";
import { parseCircular } from "@/lib/parser.mjs";

const Context = createContext(null);
export const useWorkspace = () => useContext(Context);
const KEY = "belluzzi.calendar.v1";
const initial = { events: [], examples: true, hidden: [] };
export default function Workspace({ children }) {
  const router = useRouter();
  const path = usePathname();
  const [day, setDay] = useState("");
  const [current, setCurrent] = useState("");
  const [local, setLocal] = useState(initial);
  const [token, setToken] = useState("");
  const [cloud, setCloud] = useState([]);
  const [sync, setSync] = useState("");
  const [revision, setRevision] = useState(0);
  const [modal, setModal] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [notice, setNotice] = useState(null);
  const timer = useRef();
  function notify(message, error = false) {
    clearTimeout(timer.current);
    setNotice({ message, error });
    timer.current = setTimeout(() => setNotice(null), error ? 7000 : 3600);
  }
  useEffect(() => {
    // I dati del calendario locale si leggono solo nel browser.
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .catch(() => notify("Consultazione offline non disponibile.", true));
    }
    const load = () => {
      try {
        const data = JSON.parse(localStorage.getItem(KEY) || "null");
        if (data && Array.isArray(data.events) && Array.isArray(data.hidden))
          setLocal(data);
        else if (!data) setLocal(initial);
      } catch {
        notify("Archivio del browser non disponibile.", true);
      }
    };
    const storage = (e) => {
      if (e.key === KEY) load();
    };
    const init = window.setTimeout(() => {
      const t = today();
      setDay(t);
      setCurrent(t);
      load();
    }, 0);
    window.addEventListener("storage", storage);
    return () => {
      clearTimeout(init);
      clearTimeout(timer.current);
      window.removeEventListener("storage", storage);
    };
  }, []);
  const month = day.slice(0, 7);
  useEffect(() => {
    if (!token || !month) return;
    const grid = monthGrid(month + "-01");
    let active = true;
    Promise.resolve().then(() => {
      if (active) setSync("Caricamento…");
    });
    listGoogle(token, grid[0], grid.at(-1))
      .then((result) => {
        if (active) {
          setCloud(result);
          setSync("");
        }
      })
      .catch((err) => {
        if (active) {
          setCloud([]);
          setSync(err.message);
        }
      });
    return () => {
      active = false;
    };
  }, [token, month, revision]);
  function changeAccount(value) {
    setToken(value);
    setCloud([]);
    setSync("");
    setModal(null);
    notify(
      value
        ? "Google collegato. Salvataggio sul calendario autorizzato."
        : "Calendario locale attivo.",
    );
  }
  function persist(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      throw new Error(
        "Impossibile salvare nel browser. Verifica lo spazio disponibile.",
      );
    }
    setLocal(data);
  }
  const demo =
    current && local.examples && !token
      ? samples(current).filter((e) => !local.hidden.includes(e.id))
      : [];
  const events = [...(token ? cloud : local.events), ...demo].sort(orderEvents);
  function openDocument(doc) {
    const parsed = parseCircular(doc.text, doc.name);
    setModal({ ...parsed, doc });
  }
  function addDocument(doc) {
    setDocuments((prev) => [doc, ...prev].slice(0, 15));
    openDocument(doc);
  }
  function edit(event) {
    setModal({
      event: event || {
        title: "",
        date: day,
        start: "09:00",
        end: "10:00",
        location: "",
        allDay: false,
        category: "Riunione",
      },
    });
  }
  async function save(form) {
    const event = {
      ...form,
      title: form.title.trim(),
      location: form.location.trim(),
    };
    const error = validateEvent(event);
    if (error) throw new Error(error);
    if (
      duplicate(
        events.filter((e) => !e.demo),
        event,
      )
    )
      throw new Error("Esiste già un evento con lo stesso titolo, data e ora.");
    if (token) {
      await writeGoogle(token, event);
      setRevision((n) => n + 1);
    } else {
      const data = {
        ...event,
        id: event.demo || !event.id ? crypto.randomUUID() : event.id,
        demo: false,
      };
      persist({
        ...local,
        events: [...local.events.filter((e) => e.id !== event.id), data],
        hidden: event.demo ? [...local.hidden, event.id] : local.hidden,
      });
    }
    setDay(event.date);
    setModal(null);
    notify(
      token
        ? "Evento salvato su Google Calendar."
        : "Evento salvato nel calendario locale.",
    );
    if (!["/", "/calendario"].includes(path)) router.push("/calendario");
  }
  async function remove(event) {
    if (token) {
      await deleteGoogle(token, event);
      setRevision((n) => n + 1);
    } else
      persist({
        ...local,
        events: local.events.filter((e) => e.id !== event.id),
        hidden: event.demo ? [...local.hidden, event.id] : local.hidden,
      });
    setModal(null);
    notify("Evento eliminato.");
  }
  const value = {
    day,
    setDay,
    current,
    events,
    edit,
    save,
    remove,
    documents,
    addDocument,
    openDocument,
    clearDocuments: () => setDocuments([]),
    online: !!token,
    changeAccount,
    sync,
    refresh: () => setRevision((n) => n + 1),
    examples: local.examples && !token,
    toggleExamples: () => {
      try {
        persist({ ...local, examples: !local.examples });
      } catch (err) {
        notify(err.message, true);
      }
    },
    notify,
    close: () => setModal(null),
  };
  return (
    <Context.Provider value={value}>
      <Navbar online={!!token} />
      <main className="shell">
        {day ? (
          children
        ) : (
          <p className="muted" role="status">
            Apertura calendario…
          </p>
        )}
      </main>
      {modal && <Editor {...modal} />}
      {notice && (
        <div role="status" className={"toast " + (notice.error ? "error" : "")}>
          {notice.error ? <AlertCircle /> : <CheckCircle2 />}
          {notice.message}
          <button aria-label="Chiudi avviso" onClick={() => setNotice(null)}>
            <X size={16} />
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
