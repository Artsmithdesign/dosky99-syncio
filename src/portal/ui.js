// Small helpers shared by the portal views.

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (ch) => ESC[ch]);

const DAY = 86400000;
const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const shortFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const timeFmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });

export const fmtDate = (t) => dateFmt.format(t);
export const fmtShort = (t) => shortFmt.format(t);
export const fmtNum = (n) => n.toLocaleString("en-US");

export function ago(t) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d === 1) return "yesterday at " + timeFmt.format(t);
  if (d < 7) return `${d} days ago`;
  return fmtDate(t);
}

export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

export function initials(c) {
  return ((c.first?.[0] || c.email?.[0] || "?") + (c.last?.[0] || "")).toUpperCase();
}

export function downloadCsv(filename, rows) {
  const cell = (v) => {
    const s = String(v ?? "");
    // Guard against spreadsheet formula injection, then quote.
    const safe = /^[=+\-@]/.test(s) ? "'" + s : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const csv = rows.map((r) => r.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Re-render without losing the user's place: the focused control (found
// again by id or its first data-* attribute) gets focus and caret back.
export function keepFocus(container, render) {
  const a = document.activeElement;
  let sel = null;
  let caret = null;
  if (a && container.contains(a) && a !== container) {
    if (a.id) sel = "#" + CSS.escape(a.id);
    else {
      const attr = [...a.attributes].find((x) => x.name.startsWith("data-"));
      if (attr) sel = `[${attr.name}${attr.value ? `="${CSS.escape(attr.value)}"` : ""}]`;
    }
    if ("selectionStart" in a) {
      try {
        caret = [a.selectionStart, a.selectionEnd];
      } catch {
        caret = null;
      }
    }
  }
  render();
  if (!sel) return;
  const b = container.querySelector(sel);
  if (!b) return;
  b.focus({ preventScroll: true });
  if (caret && caret[0] != null) {
    try {
      b.setSelectionRange(...caret);
    } catch {
      /* not a text field */
    }
  }
}

// Weekly buckets for the last `weeks` weeks, oldest first.
export function weekly(items, weeks, now = Date.now()) {
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  const out = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const to = end.getTime() - i * 7 * DAY;
    const from = to - 7 * DAY;
    out.push({ from: from + 1, to, count: items.filter((t) => t > from && t <= to).length });
  }
  return out;
}

// Vertical bar chart, one series: 4px rounded tops on a baseline, 2px gaps,
// recessive grid, a per-bar hover/focus tooltip, values reachable via the
// table toggle. Built as SVG + HTML so text stays crisp and selectable.
export function barChart(el, data, { label = (d) => d.label, value = (d) => d.value, unit = "" } = {}) {
  const max = Math.max(1, ...data.map(value));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const W = 640;
  const H = 220;
  const pad = { l: 34, r: 8, t: 12, b: 28 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const slot = iw / data.length;
  const bw = Math.max(6, slot - 2 - Math.min(18, slot * 0.35));
  const ticks = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  const y = (v) => pad.t + ih - (v / top) * ih;
  const bars = data
    .map((d, i) => {
      const v = value(d);
      const x = pad.l + i * slot + (slot - bw) / 2;
      const h = Math.max(v ? 2 : 0, (v / top) * ih);
      const r = Math.min(4, bw / 2, h);
      const yy = pad.t + ih - h;
      const path = h
        ? `M${x},${pad.t + ih}V${yy + r}Q${x},${yy} ${x + r},${yy}H${x + bw - r}Q${x + bw},${yy} ${x + bw},${yy + r}V${pad.t + ih}Z`
        : "";
      return `<g class="cd-bar" tabindex="0" data-i="${i}" aria-label="${esc(label(d))}: ${v}${unit}">
        <rect class="cd-bar__hit" x="${pad.l + i * slot}" y="${pad.t}" width="${slot}" height="${ih}"></rect>
        <path d="${path}"></path></g>`;
    })
    .join("");
  const every = Math.ceil(data.length / 6);
  const xLabels = data
    .map((d, i) => (i % every === data.length % every || i === data.length - 1 ? `<text x="${pad.l + i * slot + slot / 2}" y="${H - 8}" text-anchor="middle">${esc(label(d))}</text>` : ""))
    .join("");
  el.innerHTML = `
    <div class="cd-chart__plot">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart">
        ${ticks.map((v) => `<line class="cd-gridline" x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}"></line><text class="cd-tick" x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join("")}
        ${bars}
        <g class="cd-xlabels">${xLabels}</g>
      </svg>
      <div class="cd-tip" hidden></div>
    </div>`;
  const tip = el.querySelector(".cd-tip");
  const svg = el.querySelector("svg");
  const show = (g) => {
    const d = data[+g.dataset.i];
    tip.replaceChildren();
    const strong = document.createElement("strong");
    strong.textContent = `${value(d)}${unit}`;
    const span = document.createElement("span");
    span.textContent = label(d, true);
    tip.append(strong, span);
    tip.hidden = false;
    const box = g.querySelector("rect").getBoundingClientRect();
    const host = el.querySelector(".cd-chart__plot").getBoundingClientRect();
    tip.style.left = `${box.left - host.left + box.width / 2}px`;
    tip.style.top = `${g.querySelector("path").getBoundingClientRect().top - host.top - 8}px`;
    el.querySelectorAll(".cd-bar").forEach((b) => b.classList.toggle("is-on", b === g));
  };
  const hide = () => {
    tip.hidden = true;
    el.querySelectorAll(".cd-bar").forEach((b) => b.classList.remove("is-on"));
  };
  svg.addEventListener("pointermove", (e) => {
    const g = e.target.closest(".cd-bar");
    if (g) show(g);
  });
  svg.addEventListener("pointerleave", hide);
  svg.addEventListener("focusin", (e) => e.target.closest(".cd-bar") && show(e.target.closest(".cd-bar")));
  svg.addEventListener("focusout", hide);
}

function niceStep(max) {
  const raw = max / 4;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}
