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

// Arched capitals, as on the Mansfield logo: each letter set along a circle.
function arcText(ctx, text, cx, topY, radius, size, track) {
  const widths = [...text].map((ch) => ctx.measureText(ch).width + size * track);
  const total = widths.reduce((a, b) => a + b, 0) - size * track;
  let angle = -total / radius / 2;
  const cy = topY + radius;
  ctx.save();
  ctx.textAlign = "center";
  [...text].forEach((ch, i) => {
    const w = widths[i] - (i === text.length - 1 ? size * track : 0);
    const mid = angle + (ctx.measureText(ch).width / 2) / radius;
    ctx.save();
    ctx.translate(cx + Math.sin(mid) * radius, cy - Math.cos(mid) * radius);
    ctx.rotate(mid);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    angle += widths[i] / radius;
  });
  ctx.restore();
}

// The client's Mansfield Cellars label: arched wordmark, CELLARS between
// rules, the porch woodcut, "Rooted in Legacy", the wine's name.
function drawMansfield(wine, art) {
  const c = document.createElement("canvas");
  c.width = LABEL_W;
  c.height = LABEL_H;
  const ctx = c.getContext("2d");
  const cx = LABEL_W / 2;
  const bg = ctx.createRadialGradient(cx, LABEL_H * 0.45, 80, cx, LABEL_H / 2, LABEL_H * 0.8);
  bg.addColorStop(0, "#F3EAD6");
  bg.addColorStop(1, "#E4D5B4");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, LABEL_W, LABEL_H);

  ctx.strokeStyle = CELLAR;
  ctx.lineWidth = 9;
  ctx.strokeRect(34, 34, LABEL_W - 68, LABEL_H - 68);
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, LABEL_W - 112, LABEL_H - 112);

  ctx.fillStyle = CELLAR;
  ctx.font = '700 112px "Cinzel", serif';
  arcText(ctx, "MANSFIELD", cx, 205, 760, 112, 0.02);

  ctx.textAlign = "center";
  ctx.font = '500 52px "Cinzel", serif';
  tracked(ctx, "CELLARS", cx, 320, 52, 0.34);
  ctx.fillStyle = BRASS;
  ctx.fillRect(cx - 360, 302, 170, 3);
  ctx.fillRect(cx + 190, 302, 170, 3);

  if (art) {
    const w = 610;
    const h = (art.height / art.width) * w;
    ctx.drawImage(art, cx - w / 2 + 12, 365, w, h);
  }

  ctx.fillStyle = CELLAR;
  ctx.fillRect(cx - 190, 1068, 380, 2);
  ctx.font = 'italic 400 62px "IM Fell English", serif';
  ctx.fillText("Rooted in Legacy", cx, 1140);
  ctx.fillStyle = BRASS;
  [-22, 0, 22].forEach((dx) => {
    ctx.beginPath();
    ctx.arc(cx + dx, 1172, dx ? 5 : 6, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = OAK;
  ctx.font = 'italic 400 104px "IM Fell English", serif';
  ctx.fillText(wine.name, cx, 1268);
  ctx.fillStyle = CELLAR;
  ctx.font = '500 26px "Cinzel", serif';
  tracked(ctx, "750 ML  ·  FIRST RELEASE", cx, 1322, 26, 0.24);
  return c;
}

export async function makeLabels(wines, crestUrl) {
  const fonts = [
    document.fonts.load('500 86px "Cormorant Garamond"'),
    document.fonts.load('500 26px "Jost"'),
  ];
  const mans = wines.find((w) => w.style === "mansfield");
  if (mans) {
    fonts.push(
      document.fonts.load('700 112px "Cinzel"'),
      document.fonts.load('500 52px "Cinzel"'),
      document.fonts.load('italic 400 104px "IM Fell English"'),
    );
  }
  const [crest, art] = await Promise.all([
    loadImage(crestUrl),
    mans?.art ? loadImage(mans.art).catch(() => null) : null,
    ...fonts,
  ]);
  return Object.fromEntries(
    wines.map((w) => [w.key, w.style === "mansfield" ? drawMansfield(w, art) : draw(w, crest)]),
  );
}
