// OCR sperimentale, senza modelli addestrati. Si confrontano i pixel di
// caratteri isolati con quelli disegnati dal browser usando i font di sistema.
const alphabet =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzàèéìòù.,:;()/-'’°";
const W = 12,
  H = 16;
function runs(length, present) {
  const result = [];
  let start = -1;
  for (let i = 0; i <= length; i++) {
    if (i < length && present(i)) {
      if (start < 0) start = i;
    } else if (start >= 0) {
      result.push([start, i]);
      start = -1;
    }
  }
  return result;
}
function pixels(canvas) {
  const { width: w, height: h } = canvas;
  const rgba = canvas.getContext("2d").getImageData(0, 0, w, h).data;
  const ink = new Uint8Array(w * h);
  for (let p = 0; p < ink.length; p++) {
    const i = p * 4;
    ink[p] =
      rgba[i + 3] > 100 &&
      rgba[i] * 0.3 + rgba[i + 1] * 0.6 + rgba[i + 2] * 0.1 < 155
        ? 1
        : 0;
  }
  return { ink, w, h };
}
function segments({ ink, w }, a, b) {
  return runs(w, (x) => {
    for (let y = a; y < b; y++) if (ink[y * w + x]) return true;
    return false;
  });
}
function glyph({ ink, w }, left, right, top, bottom) {
  let y1 = bottom,
    y2 = top;
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++)
      if (ink[y * w + x]) {
        y1 = Math.min(y, y1);
        y2 = y + 1;
        break;
      }
  }
  const h = y2 - y1,
    width = right - left;
  const data = new Float32Array(W * H);
  for (let y = y1; y < y2; y++)
    for (let x = left; x < right; x++) {
      if (ink[y * w + x]) {
        const u = ((x - left + 0.5) * W) / width - 0.5,
          v = ((y - y1 + 0.5) * H) / h - 0.5;
        for (let i = Math.floor(u); i <= Math.ceil(u); i++)
          for (let j = Math.floor(v); j <= Math.ceil(v); j++) {
            if (i >= 0 && i < W && j >= 0 && j < H)
              data[j * W + i] +=
                ((1 - Math.abs(i - u)) * (1 - Math.abs(j - v)) * W * H) /
                (width * h);
          }
      }
    }
  return { data, ratio: width / h, h, base: bottom - y2 };
}
let shapes;
function templates() {
  if (shapes) return shapes;
  shapes = [];
  const cv = document.createElement("canvas");
  cv.width = 72;
  cv.height = 70;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  for (const font of [
    "Arial",
    "Times New Roman",
    "Courier New",
    "Verdana",
    "Georgia",
  ]) {
    for (const style of ["normal", "bold"]) {
      ctx.font = style + " 42px " + font;
      for (const char of alphabet) {
        ctx.clearRect(0, 0, 72, 70);
        ctx.fillText(char, 5, 50);
        const bitmap = pixels(cv);
        const parts = segments(bitmap, 0, 70);
        if (parts.length)
          shapes.push({
            ...glyph(bitmap, parts[0][0], parts.at(-1)[1], 0, 70),
            char,
          });
      }
    }
  }
  return shapes;
}
function match(g, height) {
  let score = Infinity,
    best = "?";
  if (g.h < height * 0.22)
    return g.base > height * 0.4 ? "'" : g.ratio > 1.75 ? "-" : ".";
  for (const shape of templates()) {
    const diff = Math.abs(Math.log(shape.ratio / g.ratio));
    if (diff > 0.6) continue;
    let err = diff * 14 + Math.abs(g.h / height - shape.h / 38) * 17;
    for (let i = 0; i < g.data.length && err < score; i++)
      err += (g.data[i] - shape.data[i]) ** 2;
    if (err < score) {
      score = err;
      best = shape.char;
    }
  }
  return best;
}
export async function readPrinted(canvas) {
  const image = pixels(canvas);
  const { ink, w, h } = image;
  const rows = runs(h, (y) => ink.subarray(y * w, (y + 1) * w).includes(1));
  const result = [];
  let count = 0;
  for (const [a, b] of rows) {
    if (b - a < 8) continue;
    const cols = segments(image, a, b);
    let line = "",
      prev = null;
    for (const [left, right] of cols) {
      if (++count > 5000)
        throw new Error("Immagine troppo complessa. Prova il testo incollato.");
      if (count % 120 === 0) await new Promise((r) => setTimeout(r, 0));
      if (prev !== null && left - prev > (b - a) * 0.27) line += " ";
      const g = glyph(image, left, right, a, b);
      line += match(g, b - a);
      prev = right;
    }
    result.push(line);
  }
  return result.join("\n").replace(/(?<=\d)[Oo](?=\d|\b)/g, "0");
}
