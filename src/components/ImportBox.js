"use client";
import { useState, useRef } from "react";
import {
  UploadCloud,
  FileText,
  ClipboardPaste,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";
import { accept, extract } from "@/lib/documents";
import { useWorkspace } from "./Workspace";
export default function ImportBox() {
  const { addDocument } = useWorkspace();
  const [loading, setLoading] = useState("");
  const [message, setMessage] = useState("");
  const [over, setOver] = useState(false);
  const [paste, setPaste] = useState(false);
  const [value, setValue] = useState("");
  const picker = useRef();
  async function load(file, example = false) {
    if (loading || (!file && !example)) return;
    setLoading("Apertura del file…");
    setMessage("");
    try {
      if (example) {
        const res = await fetch("/esempi/Collegio-docenti.pdf");
        if (!res.ok) throw new Error("Esempio non disponibile.");
        file = new File([await res.blob()], "Collegio-docenti.pdf", {
          type: "application/pdf",
        });
      }
      const result = await extract(file, setLoading);
      addDocument({
        ...result,
        name: file.name,
        file,
        id: crypto.randomUUID(),
      });
    } catch (error) {
      setMessage(
        /password/i.test(error.message)
          ? "Il PDF è protetto da password."
          : /^(Scegli|Formato|Immagine|Testo|Sono amm|Documento|Esempio)/.test(
                error.message,
              )
            ? error.message
            : "Lettura non riuscita. Controlla il file o incolla il testo.",
      );
    } finally {
      setLoading("");
    }
  }
  return (
    <section className="card upload">
      <h2>Importa circolare</h2>
      <input
        type="file"
        ref={picker}
        hidden
        accept={accept}
        aria-label="Carica documento"
        onChange={(e) => {
          const file = e.target.files[0];
          e.target.value = "";
          load(file);
        }}
      />
      {paste ? (
        <div className="paste">
          <textarea
            maxLength={100000}
            aria-label="Testo della circolare"
            placeholder="Incolla qui il testo di una circolare o di una mail…"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <button
            className="primary"
            disabled={!value.trim()}
            onClick={() => {
              addDocument({
                name: "Testo incollato",
                text: value,
                id: crypto.randomUUID(),
              });
              setValue("");
              setPaste(false);
            }}
          >
            Analizza testo <ArrowRight />
          </button>
        </div>
      ) : (
        <button
          className={"drop " + (over ? "over" : "")}
          disabled={!!loading}
          onClick={() => picker.current.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            if (e.dataTransfer.files.length > 1)
              setMessage("Carica un documento alla volta.");
            else load(e.dataTransfer.files[0]);
          }}
        >
          {loading ? (
            <>
              <LoaderCircle className="spin" />
              <strong role="status">{loading}</strong>
            </>
          ) : (
            <>
              <span className="uploadIcon">
                <UploadCloud size={26} />
              </span>
              <strong>
                Trascina un file o <span>sfoglia</span>
              </strong>
              <small>PDF, DOCX, TXT, PNG o JPG · Max 10 MB</small>
            </>
          )}
        </button>
      )}
      {message && (
        <p role="alert" className="alert">
          {message}
        </p>
      )}
      <div className="links">
        <button
          disabled={!!loading}
          onClick={() => {
            setPaste(!paste);
            setMessage("");
          }}
        >
          <ClipboardPaste />
          {paste ? "Carica file" : "Incolla testo"}
        </button>
        <button disabled={!!loading} onClick={() => load(null, true)}>
          <FileText />
          Prova esempio
        </button>
      </div>
    </section>
  );
}
