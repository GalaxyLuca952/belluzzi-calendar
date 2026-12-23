import { readPrinted } from "./ocr";
export const accept = ".pdf,.docx,.png,.jpg,.jpeg,.txt";
const maxPixels = 12000000;
function canvas(w, h) {
  if (w * h > maxPixels)
    throw new Error("Immagine troppo grande. Il limite è 12 megapixel.");
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
async function pdf(file, progress) {
  const pdfjs = await import("pdfjs-dist/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const task = pdfjs.getDocument({
    data: await file.arrayBuffer(),
    useSystemFonts: true,
    useWasm: false,
  });
  try {
    const doc = await task.promise;
    if (doc.numPages > 20)
      throw new Error("Sono ammesse al massimo 20 pagine.");
    const pages = [];
    let scanned = false;
    for (let n = 1; n <= doc.numPages; n++) {
      progress("Lettura pagina " + n + " di " + doc.numPages + "…");
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const text = content.items
        .map((i) => (i.str || "") + (i.hasEOL ? "\n" : " "))
        .join("")
        .trim();
      if (text.length >= 12) pages.push(text);
      else {
        const viewport = page.getViewport({ scale: 2.5 });
        const c = canvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
        await page.render({ canvas: c, viewport }).promise;
        pages.push(await readPrinted(c));
        scanned = true;
      }
      page.cleanup();
    }
    return { text: pages.join("\n"), scanned };
  } finally {
    await task.destroy();
  }
}
export async function extract(file, progress) {
  const ext = "." + file.name.split(".").pop().toLowerCase();
  if (!accept.split(",").includes(ext))
    throw new Error("Formato non supportato. Usa PDF, DOCX, TXT, PNG o JPG.");
  if (!file.size || file.size > 10 * 1024 * 1024)
    throw new Error("Scegli un file non vuoto di massimo 10 MB.");
  let result;
  if (ext === ".pdf") result = await pdf(file, progress);
  else if (ext === ".docx") {
    const mammoth = await import("mammoth/mammoth.browser.min.js");
    const { value } = await (mammoth.default || mammoth).extractRawText({
      arrayBuffer: await file.arrayBuffer(),
    });
    result = { text: value };
  } else if (ext === ".txt") result = { text: await file.text() };
  else {
    progress("Confronto dei caratteri stampati…");
    const bitmap = await createImageBitmap(file);
    try {
      const c = canvas(bitmap.width, bitmap.height);
      c.getContext("2d").drawImage(bitmap, 0, 0);
      result = { text: await readPrinted(c), scanned: true };
    } finally {
      bitmap.close();
    }
  }
  if (!result.text.trim())
    throw new Error(
      "Testo non rilevato. Incollalo manualmente o usa una versione digitale.",
    );
  if (result.text.length > 100000)
    throw new Error("Documento troppo lungo. Incolla solo il passaggio utile.");
  return result;
}
