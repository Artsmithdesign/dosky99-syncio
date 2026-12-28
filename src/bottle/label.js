// One concept label for every wine: black, double gold frame, the crest,
// a short rule in the wine's accent and the wine's name. Drawn at runtime,
// so a wine added in WordPress gets its label with no artwork file.

export const LABEL_W = 1024;
export const LABEL_H = 1420;

const INK = "#141011";
const GOLD = "#C6A15B";
const GILT = "#E3C98E";
const MUTED = "#9C8A6A";

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function tracked(ctx, text, x, y, size, spacing) {
  // letterSpacing where supported; plain text elsewhere.
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${size * spacing}px`;
  ctx.fillText(text, x + (size * spacing) / 2, y);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

function draw(wine, crest) {
  const c = document.createElement("canvas");
  c.width = LABEL_W;
  c.height = LABEL_H;
  const ctx = c.getContext("2d");
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, LABEL_W, LABEL_H);

  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, LABEL_W - 80, LABEL_H - 80);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(58, 58, LABEL_W - 116, LABEL_H - 116);

  const cw = 620;
  const ch = (cw * crest.height) / crest.width;
  ctx.drawImage(crest, (LABEL_W - cw) / 2, 120, cw, ch);

  ctx.fillStyle = wine.accent;
  ctx.fillRect(LABEL_W / 2 - 60, 905, 120, 5);

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = GILT;
  ctx.font = '500 86px "Cormorant Garamond", serif';
  tracked(ctx, wine.name.toUpperCase(), LABEL_W / 2, 1030, 86, 0.12);

  ctx.fillStyle = MUTED;
  ctx.font = '500 26px "Jost", sans-serif';
  tracked(ctx, "FIRST RELEASE", LABEL_W / 2, 1290, 26, 0.32);
  return c;
}

export async function makeLabels(wines, crestUrl) {
  const [crest] = await Promise.all([
    loadImage(crestUrl),
    document.fonts.load('500 86px "Cormorant Garamond"'),
    document.fonts.load('500 26px "Jost"'),
  ]);
  return Object.fromEntries(wines.map((w) => [w.key, draw(w, crest)]));
}
