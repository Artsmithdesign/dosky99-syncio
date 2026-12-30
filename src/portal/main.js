import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/jost/400.css";
import "@fontsource/jost/500.css";
import "./portal.css";
import * as store from "./store.js";
import { randomContact, randomPartner } from "./data.js";
import { drainInbox, listenInbox } from "../crm/inbox.js";
import { esc, ago, keepFocus } from "./ui.js";
import * as views from "./views.js";

const root = document.querySelector("[data-portal]");
const view = root.querySelector("[data-view]");
const drawer = document.querySelector("[data-drawer]");
const modal = document.querySelector("[data-modal]");
const toasts = document.querySelector("[data-toasts]");
const bell = root.querySelector("[data-bell]");
const bellCount = root.querySelector("[data-bell-count]");
const notes = root.querySelector("[data-notes]");

const ICON = {
  signup: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8c0-3.3 3.1-6 7-6s7 2.7 7 6M19 3v4m-2-2h4"/>',
  partner: '<path d="M7 11l3-3 3 2 4-4m-13 9l4 4 3-1 6-6-4-4M3 12l3 3"/>',
  member: '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>',
  campaign: '<path d="M3 6l9 7 9-7M3 6v12h18V6z"/>',
  info: '<path d="M12 8h.01M11 12h1v5h1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ICON.info}</svg>`;

// ---------- Context handed to every view ----------
const ctx = {
  live: true, // views set false while a form is being edited
  go: (hash) => (location.hash = hash),
  toast,
  openDrawer(render) {
    ctx.drawerRender = render;
    drawer.innerHTML = render();
    if (!drawer.open) drawer.showModal();
    drawer.querySelector("[data-autofocus]")?.focus();
  },
  refreshDrawer() {
    if (drawer.open && ctx.drawerRender) {
      const scroll = drawer.scrollTop;
      keepFocus(drawer, () => (drawer.innerHTML = ctx.drawerRender()));
      drawer.scrollTop = scroll;
      if (!drawer.contains(document.activeElement)) drawer.focus();
    }
  },
  closeDrawer: () => drawer.open && drawer.close(),
  openModal(html) {
    modal.innerHTML = html;
    modal.showModal();
    modal.querySelector("[data-autofocus]")?.focus();
  },
  closeModal: () => modal.open && modal.close(),
  drawer,
  modal,
};

drawer.addEventListener("click", (e) => {
  if (e.target === drawer || e.target.closest("[data-close]")) ctx.closeDrawer();
});
modal.addEventListener("click", (e) => {
  if (e.target === modal || e.target.closest("[data-close]")) ctx.closeModal();
});
drawer.addEventListener("close", () => {
  ctx.drawerRender = null;
  ctx.drawerFor = null;
  // Keep the address in step: closing a record returns to its list.
  const [name, id] = location.hash.slice(1).split("/");
  if (id) history.replaceState(null, "", "#" + name);
});

// ---------- Router ----------
function route() {
  const [name = "dashboard", param] = location.hash.slice(1).split("/");
  const render = views[name] || views.dashboard;
  root.querySelectorAll("[data-nav]").forEach((a) => {
    const on = a.dataset.nav === (views[name] ? name : "dashboard");
    a.classList.toggle("is-on", on);
    if (on) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (ctx.current !== name) {
    ctx.live = true;
    ctx.current = name;
    if (drawer.open && !param) ctx.closeDrawer();
    view.scrollTop = 0;
    window.scrollTo(0, 0);
  }
  render(view, ctx, param);
  document.title = `${view.querySelector("h1")?.textContent || "Cellar Door"} · Cellar Door (demo)`;
}
window.addEventListener("hashchange", route);

// Re-render the open view when data changes, unless a form is in progress.
store.subscribe((e) => {
  paintBell();
  if (e.type === "notify" || e.type === "prefs") return;
  if (ctx.live) {
    const [name = "dashboard"] = location.hash.slice(1).split("/");
    keepFocus(view, () => (views[name] || views.dashboard)(view, ctx));
  }
});

// ---------- Notifications ----------
function paintBell() {
  const unread = store.get().notifications.filter((n) => !n.read).length;
  bellCount.hidden = !unread;
  bellCount.textContent = unread > 9 ? "9+" : unread;
  bell.setAttribute("aria-label", unread ? `Notifications, ${unread} unread` : "Notifications");
  if (!notes.hidden) paintNotes();
}

function paintNotes() {
  const list = store.get().notifications;
  notes.innerHTML = `
    <header><h2>Notifications</h2><button type="button" class="cd-link" data-read-all>Mark all read</button></header>
    ${list.length ? `<ul>${list
      .map(
        (n) => `<li class="${n.read ? "" : "is-unread"}"><a href="${esc(n.link || "#dashboard")}" data-note="${n.id}">
          <span class="cd-ico cd-ico--${n.kind}">${icon(n.kind)}</span>
          <span><strong>${esc(n.title)}</strong><span>${esc(n.text)}</span><time>${ago(n.at)}</time></span></a></li>`,
      )
      .join("")}</ul>` : `<p class="cd-empty">Nothing yet.</p>`}`;
}

function setNotes(open) {
  notes.hidden = !open;
  bell.setAttribute("aria-expanded", String(open));
  if (open) paintNotes();
}
bell.addEventListener("click", () => setNotes(notes.hidden));
notes.addEventListener("click", (e) => {
  if (e.target.closest("[data-read-all]")) return store.markAllRead();
  const a = e.target.closest("[data-note]");
  if (a) {
    store.markRead(a.dataset.note);
    setNotes(false);
  }
});
document.addEventListener("click", (e) => {
  if (!notes.hidden && !notes.contains(e.target) && !bell.contains(e.target)) setNotes(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !notes.hidden) {
    setNotes(false);
    bell.focus();
  }
});

function toast(title, text = "", { kind = "info", link } = {}) {
  const t = document.createElement("div");
  t.className = "cd-toast";
  t.innerHTML = `<span class="cd-ico cd-ico--${kind}">${icon(kind)}</span>
    <span class="cd-toast__body"><strong>${esc(title)}</strong>${text ? `<span>${esc(text)}</span>` : ""}</span>
    ${link ? `<a class="cd-link" href="${esc(link)}">View</a>` : ""}
    <button type="button" class="cd-toast__x" aria-label="Dismiss">×</button>`;
  t.querySelector(".cd-toast__x").addEventListener("click", () => t.remove());
  t.querySelector("a")?.addEventListener("click", () => t.remove());
  toasts.prepend(t);
  // Re-show the popover so toasts sit above an open drawer or dialog.
  if (toasts.showPopover) {
    if (toasts.matches(":popover-open")) toasts.hidePopover();
    toasts.showPopover();
  }
  while (toasts.children.length > 3) toasts.lastChild.remove();
  setTimeout(() => {
    t.classList.add("is-leaving");
    setTimeout(() => t.remove(), 400);
  }, 6500);
}

store.onNotify((n) => {
  toast(n.title, n.text, { kind: n.kind, link: n.link });
  bell.classList.remove("is-ringing");
  void bell.offsetWidth;
  bell.classList.add("is-ringing");
  const p = store.get().prefs;
  if (p.desktop && "Notification" in window && Notification.permission === "granted" && document.hidden) {
    new Notification(`${n.title} · Cellar Door`, { body: n.text, icon: "mc/apple-touch-icon.png" });
  }
});

// ---------- Live demo activity ----------
// A believable trickle: mostly sign-ups, sometimes a founding member or a
// partner. Only while the tab is visible and "live activity" is on.
let liveTimer;
function scheduleLive(first) {
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => {
    const s = store.get();
    if (s.prefs.live && !document.hidden) {
      const roll = Math.random();
      if (roll < 0.62) store.addContact(randomContact());
      else if (roll < 0.82) {
        const wait = s.contacts.filter((c) => c.member?.stage === "invited");
        if (wait.length) store.setStage(wait[Math.floor(Math.random() * wait.length)].id, "founding");
        else store.addContact(randomContact());
      } else store.addPartner(randomPartner());
    }
    scheduleLive(false);
  }, first ? 9000 : 28000 + Math.random() * 22000);
}

// ---------- Website hand-off ----------
function takeInbox(items) {
  items.forEach((rec) => store.fromWebsite(rec));
}
takeInbox(drainInbox());
listenInbox(takeInbox);

route();
paintBell();
scheduleLive(true);
