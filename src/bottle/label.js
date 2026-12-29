// Concept labels, drawn at runtime so a wine added in WordPress gets its
// label with no artwork file.
// Mahogany Chappelle: black, double gold frame, the crest, a short rule in
// the wine's accent and the wine's name.
// Mansfield Cellars (style "mansfield"): parchment, oak and brass, set in
// the deck's Cinzel and IM Fell English.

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

const PARCHMENT = "#EEE3CB";
const CELLAR = "#1B1713";
const OAK = "#5C3D24";
const BRASS = "#9C7A42";

function drawMansfield(wine) {
  const c = document.createElement("canvas");
  c.width = LABEL_W;
  c.height = LABEL_H;
  const ctx = c.getContext("2d");
  const cx = LABEL_W / 2;
  ctx.fillStyle = PARCHMENT;
  ctx.fillRect(0, 0, LABEL_W, LABEL_H);
  // Aged edges.
  const age = ctx.createRadialGradient(cx, LABEL_H / 2, LABEL_W * 0.3, cx, LABEL_H / 2, LABEL_H * 0.75);
  age.addColorStop(0, "rgba(92,61,36,0)");
  age.addColorStop(1, "rgba(92,61,36,0.28)");
  ctx.fillStyle = age;
  ctx.fillRect(0, 0, LABEL_W, LABEL_H);

  ctx.strokeStyle = OAK;
  ctx.lineWidth = 5;
  ctx.strokeRect(40, 40, LABEL_W - 80, LABEL_H - 80);
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  ctx.strokeRect(60, 60, LABEL_W - 120, LABEL_H - 120);

  ctx.textAlign = "center";
  ctx.fillStyle = OAK;
  ctx.font = '700 32px "Cinzel", serif';
  tracked(ctx, "A MAHOGANY CHAPPELLE HOUSE", cx, 190, 32, 0.16);

  ctx.fillStyle = BRASS;
  ctx.fillRect(cx - 70, 240, 140, 3);

  ctx.fillStyle = CELLAR;
  ctx.font = '700 150px "Cinzel", serif';
  tracked(ctx, "MANSFIELD", cx, 510, 150, 0.02);
  ctx.fillStyle = OAK;
  ctx.font = '700 72px "Cinzel", serif';
  tracked(ctx, "CELLARS", cx, 615, 72, 0.4);

  // Ornament: brass rules either side of a small diamond.
  ctx.fillStyle = BRASS;
  ctx.fillRect(cx - 230, 694, 190, 2);
  ctx.fillRect(cx + 40, 694, 190, 2);
  ctx.save();
  ctx.translate(cx, 695);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-10, -10, 20, 20);
  ctx.restore();

  ctx.fillStyle = OAK;
  ctx.font = 'italic 400 150px "IM Fell English", serif';
  ctx.fillText(wine.name, cx, 890);
  ctx.fillStyle = CELLAR;
  ctx.font = 'italic 400 50px "IM Fell English", serif';
  ctx.fillText("Robust reds, made to be opened slowly", cx, 970);

  ctx.fillStyle = OAK;
  ctx.font = '700 28px "Cinzel", serif';
  tracked(ctx, "FIRST RELEASE", cx, 1290, 28, 0.32);
  return c;
}

export async function makeLabels(wines, crestUrl) {
  const fonts = [
    document.fonts.load('500 86px "Cormorant Garamond"'),
    document.fonts.load('500 26px "Jost"'),
  ];
  if (wines.some((w) => w.style === "mansfield")) {
    fonts.push(document.fonts.load('700 150px "Cinzel"'), document.fonts.load('italic 400 120px "IM Fell English"'));
  }
  const [crest] = await Promise.all([loadImage(crestUrl), ...fonts]);
  return Object.fromEntries(
    wines.map((w) => [w.key, w.style === "mansfield" ? drawMansfield(w) : draw(w, crest)]),
  );
}
