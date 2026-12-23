// Il lettore PDF e il suo worker devono avere la stessa versione.
import { copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
copyFileSync(
  fileURLToPath(import.meta.resolve("pdfjs-dist/build/pdf.worker.min.mjs")),
  "public/pdf.worker.min.mjs",
);
