// Portal views. Each takes (el, ctx, param) and renders from the store.
import * as store from "./store.js";
import { LISTS, WINES, STAGES, PARTNER_STATUSES } from "./data.js";
import { esc, fmtDate, fmtShort, fmtNum, ago, pct, initials, downloadCsv, barChart, keepFocus } from "./ui.js";

const DAY = 86400000;
const listName = (id) => LISTS.find((l) => l.id === id)?.name || id;
const stageName = (id) => STAGES.find((s) => s.id === id)?.name || "";
const name = (c) => store.fullName(c) || c.email;
const place = (c) => [c.city, c.region].filter(Boolean).join(", ");

function head(title, sub = "", actions = "") {
  return `<header class="cd-head"><div><h1>${esc(title)}</h1>${sub ? `<p>${sub}</p>` : ""}</div>${actions ? `<div class="cd-head__actions">${actions}</div>` : ""}</header>`;
}

const badge = (text, tone = "") => `<span class="cd-badge ${tone ? "cd-badge--" + tone : ""}">${esc(text)}</span>`;

// =====================================================================
// Dashboard
// =====================================================================
export function dashboard(el, ctx) {
  const s = store.get();
  const range = ctx.range || 30;
  const now = Date.now();
  const inRange = (t, k = 0) => t > now - (k + 1) * range * DAY && t <= now - k * range * DAY;
  const created = s.contacts.map((c) => c.created);
  const fresh = created.filter((t) => inRange(t)).length;
  const before = created.filter((t) => inRange(t, 1)).length;
  const delta = before ? Math.round(((fresh - before) / before) * 100) : 0;
  const subscribed = s.contacts.filter((c) => c.status === "subscribed").length;
  const members = s.contacts.filter((c) => c.member);
  const founding = members.filter((c) => c.member.stage === "founding").length;
  const journey = s.contacts.filter((c) => c.lists.includes("south-africa-2027")).length;
  const newPartners = s.partners.filter((p) => p.status === "new").length;
  const waitlist = members.filter((c) => c.member.stage === "waitlist").length;
  const drafts = s.campaigns.filter((m) => m.status === "draft");

  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  // Buckets: daily for 7 and 30 days, weekly for 90.
  const buckets = [];
  if (range <= 30) {
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    for (let i = range - 1; i >= 0; i--) {
      const to = end.getTime() - i * DAY;
      buckets.push({ from: to - DAY, to, value: created.filter((t) => t > to - DAY && t <= to).length });
    }
  } else {
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    for (let i = 12; i >= 0; i--) {
      const to = end.getTime() - i * 7 * DAY;
      buckets.push({ from: to - 7 * DAY, to, value: created.filter((t) => t > to - 7 * DAY && t <= to).length, week: true });
    }
  }

  const steps = [];
  if (newPartners) steps.push([`Reply to ${newPartners} partner ${newPartners > 1 ? "applications" : "application"}`, "#partners"]);
  if (waitlist) steps.push([`Invite ${waitlist} ${waitlist > 1 ? "people" : "person"} from the membership waitlist`, "#members"]);
  drafts.forEach((m) => steps.push([`Finish the draft “${m.name}”`, "#campaigns/" + m.id]));
  if (!steps.length) steps.push(["You are all caught up.", "#contacts"]);

  const listRows = LISTS.map((l) => ({ ...l, n: s.contacts.filter((c) => c.lists.includes(l.id) && c.status === "subscribed").length }));
  const maxList = Math.max(...listRows.map((l) => l.n), 1);

  const feed = [
    ...s.contacts.flatMap((c) => c.activity.slice(0, 2).map((a) => ({ at: a.at, who: name(c), text: a.text, link: "#contacts/" + c.id }))),
    ...s.partners.map((p) => ({ at: p.created, who: p.company, text: "Applied as a " + p.type.toLowerCase() + " partner", link: "#partners/" + p.id })),
  ]
    .sort((a, b) => b.at - a.at)
    .slice(0, 8);

  const tiles = [
    ["New sign-ups", fmtNum(fresh), before ? `${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta)}% vs previous ${range} days` : `in the last ${range} days`, delta >= 0 ? "up" : "down", "#contacts"],
    ["Subscribed contacts", fmtNum(subscribed), `${fmtNum(s.contacts.length)} contacts in total`, "", "#contacts"],
    ["Founding membership", fmtNum(members.length), `${founding} founding members so far`, "", "#members"],
    ["South Africa journey", fmtNum(journey), "people asked about a seat", "", "#lists"],
    ["Partners waiting", fmtNum(newPartners), "new applications", newPartners ? "attention" : "", "#partners"],
  ];

  el.innerHTML = `
    ${head(`${hello}, ${s.business.owner}.`, "Here is how the first pour is filling up.")}
    <div class="cd-filters" role="group" aria-label="Date range">
      ${[7, 30, 90].map((r) => `<button type="button" class="cd-chip ${r === range ? "is-on" : ""}" data-range="${r}" aria-pressed="${r === range}">Last ${r} days</button>`).join("")}
    </div>
    <section class="cd-tiles" aria-label="Key numbers">
      ${tiles
        .map(
          ([label, value, sub, tone, link]) => `<a class="cd-tile" href="${link}">
          <span class="cd-tile__label">${label}</span>
          <strong class="cd-tile__value">${value}</strong>
          <span class="cd-tile__sub ${tone ? "is-" + tone : ""}">${sub}</span></a>`,
        )
        .join("")}
    </section>
    <div class="cd-grid">
      <section class="cd-card cd-card--wide">
        <header class="cd-card__head"><h2>Sign-ups ${range <= 30 ? "per day" : "per week"}</h2><button type="button" class="cd-link" data-table aria-pressed="${!!ctx.showTable}">${ctx.showTable ? "Show chart" : "Show as table"}</button></header>
        <div class="cd-chart" data-chart ${ctx.showTable ? "hidden" : ""}></div>
        ${ctx.showTable ? `<table class="cd-table cd-table--compact"><thead><tr><th>${range <= 30 ? "Day" : "Week ending"}</th><th class="num">Sign-ups</th></tr></thead><tbody>${buckets
          .slice()
          .reverse()
          .map((b) => `<tr><td>${fmtShort(b.to)}</td><td class="num">${b.value}</td></tr>`)
          .join("")}</tbody></table>` : ""}
      </section>
      <section class="cd-card">
        <header class="cd-card__head"><h2>Next steps</h2></header>
        <ul class="cd-steps">${steps.map(([t, l]) => `<li><a href="${l}">${esc(t)}<span aria-hidden="true">→</span></a></li>`).join("")}</ul>
      </section>
      <section class="cd-card">
        <header class="cd-card__head"><h2>Mailing lists</h2><a class="cd-link" href="#lists">All lists</a></header>
        <ul class="cd-hbars">${listRows
          .map((l) => `<li><span class="cd-hbars__label">${esc(l.name)}</span><span class="cd-hbars__track"><span style="width:${(l.n / maxList) * 100}%"></span></span><span class="cd-hbars__value">${l.n}</span></li>`)
          .join("")}</ul>
      </section>
      <section class="cd-card cd-card--wide">
        <header class="cd-card__head"><h2>Recent activity</h2></header>
        <ol class="cd-feed">${feed
          .map((f) => `<li><a href="${f.link}"><strong>${esc(f.who)}</strong> <span>${esc(f.text)}</span></a><time>${ago(f.at)}</time></li>`)
          .join("")}</ol>
      </section>
    </div>`;

  if (!ctx.showTable) {
    barChart(el.querySelector("[data-chart]"), buckets, {
      value: (d) => d.value,
      label: (d, long) => (d.week ? (long ? "Week ending " + fmtShort(d.to) : fmtShort(d.to)) : fmtShort(d.to)),
      unit: "",
    });
  }
  el.querySelectorAll("[data-range]").forEach((b) =>
    b.addEventListener("click", () => {
      ctx.range = +b.dataset.range;
      dashboard(el, ctx);
    }),
  );
  el.querySelector("[data-table]").addEventListener("click", () => {
    ctx.showTable = !ctx.showTable;
    dashboard(el, ctx);
  });
}

// =====================================================================
// Contacts
// =====================================================================
function filteredContacts(f) {
  const q = (f.q || "").trim().toLowerCase();
  return store.get().contacts.filter((c) => {
    if (f.list && !c.lists.includes(f.list)) return false;
    if (f.status && c.status !== f.status) return false;
    if (f.source && c.source !== f.source) return false;
    if (q && !`${c.first} ${c.last} ${c.email} ${c.city}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function contactRows(rows, sel) {
  return rows
    .map((c) => {
      const extra = c.lists.length - 2;
      return `<tr data-row="${c.id}" class="${sel.has(c.id) ? "is-selected" : ""}">
        <td class="cd-check"><input type="checkbox" data-pick="${c.id}" ${sel.has(c.id) ? "checked" : ""} aria-label="Select ${esc(name(c))}" /></td>
        <td><button type="button" class="cd-person" data-open="${c.id}"><span class="cd-avatar cd-avatar--sm" aria-hidden="true">${esc(initials(c))}</span><span><strong>${esc(name(c))}</strong><small>${esc(c.email)}</small></span></button></td>
        <td class="cd-hide-sm">${esc(place(c)) || "—"}</td>
        <td class="cd-hide-sm">${c.lists.slice(0, 2).map((l) => badge(listName(l))).join(" ")}${extra > 0 ? ` <span class="cd-more">+${extra}</span>` : ""}</td>
        <td>${c.status === "unsubscribed" ? badge("Unsubscribed", "muted") : c.member ? badge(stageName(c.member.stage), c.member.stage === "founding" ? "gold" : "") : ""}</td>
        <td class="cd-hide-sm num">${fmtShort(c.created)}</td>
      </tr>`;
    })
    .join("");
}

export function contacts(el, ctx, param) {
  const s = store.get();
  const f = (ctx.cf ||= { q: "", list: "", status: "", source: "", limit: 50 });
  const sel = (ctx.sel ||= new Set());
  const rows = filteredContacts(f);
  const sources = [...new Set(s.contacts.map((c) => c.source))].sort();

  el.innerHTML = `
    ${head("Contacts", `${fmtNum(s.contacts.length)} people. Everyone who signed up, was added by hand or came from an event.`, `
      <button type="button" class="cd-btn cd-btn--ghost" data-export>Export CSV</button>
      <button type="button" class="cd-btn" data-add>Add contact</button>`)}
    <div class="cd-filters cd-filters--form">
      <label class="cd-search"><span class="cd-sr">Search contacts</span><input id="cd-q" type="search" placeholder="Search name, email or city" value="${esc(f.q)}" data-f="q" /></label>
      <label><span class="cd-sr">List</span><select id="cd-fl" data-f="list"><option value="">All lists</option>${LISTS.map((l) => `<option value="${l.id}" ${f.list === l.id ? "selected" : ""}>${esc(l.name)}</option>`).join("")}</select></label>
      <label><span class="cd-sr">Status</span><select id="cd-fs" data-f="status"><option value="">Any status</option><option value="subscribed" ${f.status === "subscribed" ? "selected" : ""}>Subscribed</option><option value="unsubscribed" ${f.status === "unsubscribed" ? "selected" : ""}>Unsubscribed</option></select></label>
      <label><span class="cd-sr">Source</span><select id="cd-fo" data-f="source"><option value="">Any source</option>${sources.map((x) => `<option ${f.source === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>
    </div>
    <div class="cd-bulk" ${sel.size ? "" : "hidden"} data-bulk>
      <strong>${sel.size} selected</strong>
      <label><span class="cd-sr">Add selected to list</span><select data-bulk-list><option value="">Add to list…</option>${LISTS.map((l) => `<option value="${l.id}">${esc(l.name)}</option>`).join("")}</select></label>
      <button type="button" class="cd-btn cd-btn--ghost cd-btn--sm" data-bulk-export>Export selected</button>
      <button type="button" class="cd-link" data-bulk-clear>Clear</button>
    </div>
    <p class="cd-count" data-count>${rows.length === s.contacts.length ? "" : `${fmtNum(rows.length)} match`}</p>
    <div class="cd-tablewrap">
      <table class="cd-table">
        <thead><tr><th class="cd-check"><input type="checkbox" data-pick-all aria-label="Select all shown" /></th><th>Name</th><th class="cd-hide-sm">Location</th><th class="cd-hide-sm">Lists</th><th>Membership</th><th class="cd-hide-sm num">Joined</th></tr></thead>
        <tbody data-rows>${contactRows(rows.slice(0, f.limit), sel)}</tbody>
      </table>
      ${rows.length ? "" : `<p class="cd-empty">No contacts match. <button type="button" class="cd-link" data-clear-f>Clear filters</button></p>`}
    </div>
    ${rows.length > f.limit ? `<button type="button" class="cd-btn cd-btn--ghost cd-more-btn" data-more>Show more (${fmtNum(rows.length - f.limit)} left)</button>` : ""}`;

  const rerender = () => keepFocus(el, () => contacts(el, ctx));
  el.querySelectorAll("[data-f]").forEach((input) =>
    input.addEventListener(input.tagName === "SELECT" ? "change" : "input", () => {
      f[input.dataset.f] = input.value;
      f.limit = 50;
      rerender();
    }),
  );
  el.querySelector("[data-clear-f]")?.addEventListener("click", () => {
    Object.assign(f, { q: "", list: "", status: "", source: "" });
    rerender();
  });
  el.querySelector("[data-more]")?.addEventListener("click", () => {
    f.limit += 50;
    rerender();
  });
  el.querySelector("[data-rows]").addEventListener("click", (e) => {
    const pick = e.target.closest("[data-pick]");
    if (pick) {
      pick.checked ? sel.add(pick.dataset.pick) : sel.delete(pick.dataset.pick);
      return rerender();
    }
    const open = e.target.closest("[data-open]");
    if (open) ctx.go("#contacts/" + open.dataset.open);
  });
  el.querySelector("[data-pick-all]").addEventListener("change", (e) => {
    rows.slice(0, f.limit).forEach((c) => (e.target.checked ? sel.add(c.id) : sel.delete(c.id)));
    rerender();
  });
  el.querySelector("[data-bulk-clear]").addEventListener("click", () => {
    sel.clear();
    rerender();
  });
  el.querySelector("[data-bulk-list]").addEventListener("change", (e) => {
    if (!e.target.value) return;
    const n = sel.size;
    store.bulkAddToList([...sel], e.target.value);
    ctx.toast("Added to list", `${n} ${n > 1 ? "contacts" : "contact"} added to ${listName(e.target.value)}`, { kind: "info" });
    sel.clear();
  });
  const exportRows = (list) => [
    ["First name", "Last name", "Email", "City", "Region", "Source", "Joined", "Status", "Lists", "Favourite wines", "Membership"],
    ...list.map((c) => [c.first, c.last, c.email, c.city, c.region, c.source, new Date(c.created).toISOString().slice(0, 10), c.status, c.lists.map(listName).join("; "), c.wines.map((w) => WINES[w]).join("; "), c.member ? stageName(c.member.stage) : ""]),
  ];
  el.querySelector("[data-export]").addEventListener("click", () => {
    downloadCsv("mahogany-chappelle-contacts.csv", exportRows(rows));
    ctx.toast("Export ready", `${rows.length} contacts saved as a CSV file`);
  });
  el.querySelector("[data-bulk-export]").addEventListener("click", () => {
    const list = s.contacts.filter((c) => sel.has(c.id));
    downloadCsv("mahogany-chappelle-selected.csv", exportRows(list));
    ctx.toast("Export ready", `${list.length} contacts saved as a CSV file`);
  });
  el.querySelector("[data-add]").addEventListener("click", () => addContactModal(ctx));

  if (param && store.contactById(param) && ctx.drawerFor !== param) {
    ctx.drawerFor = param;
    openContact(ctx, param);
  }
  if (!param) ctx.drawerFor = null;
}

function addContactModal(ctx) {
  ctx.openModal(`
    <form class="cd-form" method="dialog" data-new-contact>
      <header class="cd-modal__head"><h2>Add a contact</h2><button type="button" class="cd-x" data-close aria-label="Close">×</button></header>
      <div class="cd-row2">
        <label>First name<input name="first" required data-autofocus autocomplete="off" /></label>
        <label>Last name<input name="last" autocomplete="off" /></label>
      </div>
      <label>Email<input name="email" type="email" required autocomplete="off" /></label>
      <div class="cd-row2">
        <label>City<input name="city" autocomplete="off" /></label>
        <label>Source<select name="source"><option>Event</option><option>Referral</option><option>Instagram</option><option>Phone or WhatsApp</option><option>Imported</option></select></label>
      </div>
      <fieldset><legend>Lists</legend>${LISTS.map((l) => `<label class="cd-checkline"><input type="checkbox" name="lists" value="${l.id}" ${l.id === "first-pour" ? "checked" : ""} /> ${esc(l.name)}</label>`).join("")}</fieldset>
      <label class="cd-checkline"><input type="checkbox" name="consent" required /> They agreed to hear from Mahogany Chappelle</label>
      <p class="cd-form__error" data-err hidden></p>
      <footer class="cd-modal__foot"><button type="button" class="cd-btn cd-btn--ghost" data-close>Cancel</button><button class="cd-btn">Add contact</button></footer>
    </form>`);
  const form = ctx.modal.querySelector("[data-new-contact]");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const email = String(d.get("email")).trim();
    if (store.get().contacts.some((c) => c.email.toLowerCase() === email.toLowerCase())) {
      const err = form.querySelector("[data-err]");
      err.textContent = "Someone with that email is already in your contacts.";
      err.hidden = false;
      return;
    }
    const lists = d.getAll("lists");
    const c = store.addContact(
      {
        id: "c" + Date.now().toString(36),
        first: String(d.get("first")).trim(),
        last: String(d.get("last")).trim(),
        email,
        city: String(d.get("city")).trim(),
        region: "",
        source: d.get("source"),
        created: Date.now(),
        lists: lists.length ? lists : ["first-pour"],
        wines: [],
        status: "subscribed",
        member: lists.includes("founding-membership") ? { stage: "waitlist", since: Date.now() } : null,
        notes: [],
        activity: [],
      },
      { silent: true },
    );
    ctx.closeModal();
    ctx.toast("Contact added", `${name(c)} is in your contacts`);
    ctx.go("#contacts/" + c.id);
  });
}

function openContact(ctx, id) {
  const render = () => {
    const c = store.contactById(id);
    if (!c) return `<p class="cd-empty">This contact was deleted.</p>`;
    return `
    <header class="cd-drawer__head">
      <span class="cd-avatar" aria-hidden="true">${esc(initials(c))}</span>
      <div><h2>${esc(name(c))}</h2><p>${esc(c.email)}</p></div>
      <button type="button" class="cd-x" data-close aria-label="Close" data-autofocus>×</button>
    </header>
    <dl class="cd-facts">
      <div><dt>Location</dt><dd>${esc(place(c)) || "—"}</dd></div>
      <div><dt>Source</dt><dd>${esc(c.source)}</dd></div>
      <div><dt>Joined</dt><dd>${fmtDate(c.created)}</dd></div>
      <div><dt>Favourite wines</dt><dd>${c.wines.length ? c.wines.map((w) => esc(WINES[w])).join(", ") : "—"}</dd></div>
    </dl>
    <section class="cd-drawer__sec">
      <h3>Email</h3>
      <label class="cd-switch"><input type="checkbox" data-sub ${c.status === "subscribed" ? "checked" : ""} /><span>${c.status === "subscribed" ? "Subscribed to emails" : "Unsubscribed"}</span></label>
    </section>
    <section class="cd-drawer__sec">
      <h3>Founding membership</h3>
      <label class="cd-inline"><span class="cd-sr">Membership stage</span><select data-stage><option value="">Not interested yet</option>${STAGES.map((st) => `<option value="${st.id}" ${c.member?.stage === st.id ? "selected" : ""}>${esc(st.name)}</option>`).join("")}</select></label>
    </section>
    <section class="cd-drawer__sec">
      <h3>Lists</h3>
      ${LISTS.map((l) => `<label class="cd-checkline"><input type="checkbox" data-list="${l.id}" ${c.lists.includes(l.id) ? "checked" : ""} /> ${esc(l.name)}</label>`).join("")}
    </section>
    <section class="cd-drawer__sec">
      <h3>Notes</h3>
      <form class="cd-note-form" data-note-form><label class="cd-sr" for="cd-note">Add a note</label><textarea id="cd-note" rows="2" placeholder="Met at the Atlanta tasting, loves rosé…"></textarea><button class="cd-btn cd-btn--sm">Add note</button></form>
      ${c.notes.length ? `<ul class="cd-notes-list">${c.notes.map((n) => `<li><p>${esc(n.text)}</p><time>${ago(n.at)}</time></li>`).join("")}</ul>` : ""}
    </section>
    <section class="cd-drawer__sec">
      <h3>Activity</h3>
      <ol class="cd-timeline">${c.activity.map((a) => `<li><span>${esc(a.text)}</span><time>${fmtDate(a.at)}</time></li>`).join("")}</ol>
    </section>
    <footer class="cd-drawer__foot"><button type="button" class="cd-link cd-link--danger" data-delete>Delete contact</button></footer>`;
  };
  ctx.openDrawer(render);
  bindContactDrawer(ctx, id);
}

function bindContactDrawer(ctx, id) {
  const d = ctx.drawer;
  const again = () => {
    ctx.refreshDrawer();
    bindContactDrawer(ctx, id);
  };
  d.querySelector("[data-sub]")?.addEventListener("change", (e) => {
    store.updateContact(id, { status: e.target.checked ? "subscribed" : "unsubscribed" }, e.target.checked ? "Resubscribed to emails" : "Unsubscribed from emails");
    again();
  });
  d.querySelector("[data-stage]")?.addEventListener("change", (e) => {
    if (e.target.value) store.setStage(id, e.target.value);
    else store.updateContact(id, { member: null }, "Removed from founding membership");
    again();
  });
  d.querySelectorAll("[data-list]").forEach((cb) =>
    cb.addEventListener("change", () => {
      store.toggleList(id, cb.dataset.list);
      again();
    }),
  );
  d.querySelector("[data-note-form]")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const t = d.querySelector("#cd-note").value.trim();
    if (!t) return;
    store.addNote(id, t);
    again();
  });
  d.querySelector("[data-delete]")?.addEventListener("click", () => {
    const c = store.contactById(id);
    ctx.openModal(`
      <div class="cd-form">
        <header class="cd-modal__head"><h2>Delete ${esc(name(c))}?</h2></header>
        <p>They will be removed from every list and their history deleted. This cannot be undone.</p>
        <footer class="cd-modal__foot"><button type="button" class="cd-btn cd-btn--ghost" data-close data-autofocus>Keep</button><button type="button" class="cd-btn cd-btn--danger" data-yes>Delete</button></footer>
      </div>`);
    ctx.modal.querySelector("[data-yes]").addEventListener("click", () => {
      ctx.closeModal();
      ctx.closeDrawer();
      store.deleteContact(id);
      ctx.toast("Contact deleted", name(c));
    });
  });
}

// =====================================================================
// Members
// =====================================================================
export function members(el, ctx, param) {
  const s = store.get();
  const by = Object.fromEntries(STAGES.map((st) => [st.id, s.contacts.filter((c) => c.member?.stage === st.id).sort((a, b) => b.member.since - a.member.since)]));
  const total = s.contacts.filter((c) => c.member).length;
  const action = {
    waitlist: ["Invite", "invited"],
    invited: ["Mark as founding member", "founding"],
  };
  el.innerHTML = `
    ${head("Founding members", `${total} people in the membership pipeline. Membership opens with the first release.`, by.waitlist.length ? `<button type="button" class="cd-btn" data-invite-all>Invite all ${by.waitlist.length} on the waitlist</button>` : "")}
    <div class="cd-board">
      ${STAGES.map(
        (st) => `<section class="cd-col" aria-labelledby="col-${st.id}">
          <header><h2 id="col-${st.id}">${esc(st.name)}</h2><span class="cd-col__n">${by[st.id].length}</span><p>${esc(st.note)}</p></header>
          ${by[st.id].length ? `<ul>${by[st.id]
            .slice(0, 40)
            .map(
              (c) => `<li class="cd-mcard">
              <button type="button" class="cd-person" data-open="${c.id}"><span class="cd-avatar cd-avatar--sm" aria-hidden="true">${esc(initials(c))}</span><span><strong>${esc(name(c))}</strong><small>${esc(place(c)) || esc(c.email)} · ${ago(c.member.since)}</small></span></button>
              ${action[st.id] ? `<button type="button" class="cd-btn cd-btn--ghost cd-btn--sm" data-move="${c.id}" data-to="${action[st.id][1]}">${action[st.id][0]}</button>` : ""}
            </li>`,
            )
            .join("")}</ul>${by[st.id].length > 40 ? `<p class="cd-col__more">+${by[st.id].length - 40} more in <a href="#contacts">Contacts</a></p>` : ""}` : `<p class="cd-empty">${st.id === "active" ? "Opens with the first release." : "No one here yet."}</p>`}
        </section>`,
      ).join("")}
    </div>`;
  el.querySelectorAll("[data-move]").forEach((b) =>
    b.addEventListener("click", () => {
      const c = store.contactById(b.dataset.move);
      store.setStage(b.dataset.move, b.dataset.to);
      if (b.dataset.to === "invited") ctx.toast("Invitation sent", `${name(c)} was invited to founding membership (demo: no email sent)`, { kind: "member" });
    }),
  );
  el.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => ctx.go("#contacts/" + b.dataset.open)));
  el.querySelector("[data-invite-all]")?.addEventListener("click", () => {
    const ids = by.waitlist.map((c) => c.id);
    ctx.openModal(`
      <div class="cd-form">
        <header class="cd-modal__head"><h2>Invite ${ids.length} people?</h2></header>
        <p>Each person on the waitlist gets the founding membership invitation email. In this demo nothing is sent.</p>
        <footer class="cd-modal__foot"><button type="button" class="cd-btn cd-btn--ghost" data-close>Cancel</button><button type="button" class="cd-btn" data-yes data-autofocus>Send ${ids.length} invitations</button></footer>
      </div>`);
    ctx.modal.querySelector("[data-yes]").addEventListener("click", () => {
      ctx.closeModal();
      store.inviteAll(ids);
      store.notify({ kind: "member", title: "Invitations sent", text: `${ids.length} founding membership invitations went out`, link: "#members" });
    });
  });
}

// =====================================================================
// Lists and segments
// =====================================================================
export function lists(el, ctx) {
  const s = store.get();
  const now = Date.now();
  const regions = [...new Set(s.contacts.map((c) => c.region).filter(Boolean))].sort();
  const rule = (ctx.rule ||= { list: "", wine: "", region: "", days: "", stage: "" });
  const cleanRule = () => Object.fromEntries(Object.entries(rule).filter(([, v]) => v).map(([k, v]) => [k, k === "days" ? +v : v]));
  const count = () => s.contacts.filter((c) => store.matches(c, cleanRule())).length;

  el.innerHTML = `
    ${head("Mailing lists", "People join lists from the website sign-up. Segments are saved filters you can email.")}
    <section class="cd-listcards">
      ${LISTS.map((l) => {
        const people = s.contacts.filter((c) => c.lists.includes(l.id));
        const subs = people.filter((c) => c.status === "subscribed").length;
        const recent = people.filter((c) => now - c.created < 30 * DAY).length;
        const last = s.campaigns.filter((m) => m.audience === l.id && m.status === "sent").sort((a, b) => b.at - a.at)[0];
        return `<article class="cd-card cd-listcard">
          <h2>${esc(l.name)}</h2><p>${esc(l.note)}</p>
          <strong class="cd-listcard__n">${fmtNum(subs)}<small> subscribed</small></strong>
          <span class="cd-tile__sub is-up">+${recent} in the last 30 days</span>
          <p class="cd-listcard__last">${last ? `Last email ${ago(last.at)}: “${esc(last.name)}”` : "Not emailed yet"}</p>
          <footer><a class="cd-link" href="#contacts" data-view-list="${l.id}">View people</a><button type="button" class="cd-btn cd-btn--sm" data-email="${l.id}">Email this list</button></footer>
        </article>`;
      }).join("")}
    </section>

    <section class="cd-card cd-seg">
      <header class="cd-card__head"><h2>Build a segment</h2><span class="cd-seg__count" data-seg-count aria-live="polite">${count()} people</span></header>
      <form class="cd-seg__form" data-seg>
        <label>In list<select data-r="list"><option value="">Any list</option>${LISTS.map((l) => `<option value="${l.id}" ${rule.list === l.id ? "selected" : ""}>${esc(l.name)}</option>`).join("")}</select></label>
        <label>Likes<select data-r="wine"><option value="">Any wine</option>${Object.entries(WINES).map(([k, v]) => `<option value="${k}" ${rule.wine === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>
        <label>Lives in<select data-r="region"><option value="">Anywhere</option>${regions.map((r) => `<option ${rule.region === r ? "selected" : ""}>${esc(r)}</option>`).join("")}</select></label>
        <label>Membership<select data-r="stage"><option value="">Any</option>${STAGES.map((st) => `<option value="${st.id}" ${rule.stage === st.id ? "selected" : ""}>${esc(st.name)}</option>`).join("")}</select></label>
        <label>Joined<select data-r="days"><option value="">Any time</option>${[7, 30, 90].map((d) => `<option value="${d}" ${+rule.days === d ? "selected" : ""}>Last ${d} days</option>`).join("")}</select></label>
        <label class="cd-seg__name">Segment name<input data-seg-name placeholder="e.g. Atlanta rosé lovers" required /></label>
        <button class="cd-btn">Save segment</button>
      </form>
    </section>

    <section class="cd-card">
      <header class="cd-card__head"><h2>Saved segments</h2></header>
      ${s.segments.length ? `<table class="cd-table"><thead><tr><th>Name</th><th>Who</th><th class="num">People</th><th></th></tr></thead><tbody>${s.segments
        .map((sg) => `<tr><td><strong>${esc(sg.name)}</strong></td><td>${esc(store.describeRule(sg.rule))}</td><td class="num">${store.audience(sg.id).length}</td><td class="cd-actions"><button type="button" class="cd-link" data-email="${sg.id}">Email</button><button type="button" class="cd-link cd-link--danger" data-del-seg="${sg.id}">Delete</button></td></tr>`)
        .join("")}</tbody></table>` : `<p class="cd-empty">No segments yet. Build one above, for example everyone in Georgia who likes rosé.</p>`}
    </section>`;

  const form = el.querySelector("[data-seg]");
  form.querySelectorAll("[data-r]").forEach((sel) =>
    sel.addEventListener("change", () => {
      rule[sel.dataset.r] = sel.value;
      el.querySelector("[data-seg-count]").textContent = `${count()} people`;
    }),
  );
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nm = form.querySelector("[data-seg-name]").value.trim();
    if (!nm) return;
    store.addSegment(nm, cleanRule());
    ctx.rule = null;
    ctx.toast("Segment saved", `“${nm}” is ready to email`);
  });
  el.querySelectorAll("[data-view-list]").forEach((a) =>
    a.addEventListener("click", () => {
      ctx.cf = { q: "", list: a.dataset.viewList, status: "", source: "", limit: 50 };
    }),
  );
  el.querySelectorAll("[data-email]").forEach((b) => b.addEventListener("click", () => newCampaign(ctx, b.dataset.email)));
  el.querySelectorAll("[data-del-seg]").forEach((b) => b.addEventListener("click", () => store.deleteSegment(b.dataset.delSeg)));
}

// =====================================================================
// Campaigns
// =====================================================================
function newCampaign(ctx, audienceId = "first-pour") {
  const m = store.saveCampaign({
    id: "m" + Date.now().toString(36),
    name: "Untitled update",
    subject: "",
    preheader: "",
    audience: audienceId,
    body: "Hello {first name},\n\n\n\nWith gratitude,\nChudney",
    status: "draft",
    at: Date.now(),
    recipients: 0,
    opens: 0,
    clicks: 0,
  });
  ctx.go("#campaigns/" + m.id);
}

export function campaigns(el, ctx, param) {
  const m = param && store.campaignById(param);
  if (m && m.status !== "sent") return composer(el, ctx, m);
  ctx.live = true;
  const s = store.get();
  const sent = s.campaigns.filter((x) => x.status === "sent");
  const avgOpen = sent.length ? Math.round(sent.reduce((a, x) => a + pct(x.opens, x.recipients), 0) / sent.length) : 0;
  const statusBadge = (x) => (x.status === "sent" ? badge("Sent", "good") : x.status === "scheduled" ? badge("Scheduled", "gold") : badge("Draft", "muted"));

  el.innerHTML = `
    ${head("Campaigns", `Emails to your lists. ${sent.length} sent so far, ${avgOpen}% average opens.`, `<button type="button" class="cd-btn" data-new>New campaign</button>`)}
    <div class="cd-tablewrap">
      <table class="cd-table">
        <thead><tr><th>Campaign</th><th class="cd-hide-sm">Audience</th><th>Status</th><th class="cd-hide-sm num">Sent to</th><th class="num">Opens</th><th class="cd-hide-sm num">Clicks</th></tr></thead>
        <tbody>${s.campaigns
          .slice()
          .sort((a, b) => (a.status === "sent") - (b.status === "sent") || b.at - a.at)
          .map(
            (x) => `<tr>
            <td><a class="cd-person" href="#campaigns/${x.id}" ${x.status === "sent" ? `data-report="${x.id}"` : ""}><span><strong>${esc(x.name)}</strong><small>${esc(x.subject) || "No subject yet"}</small></span></a></td>
            <td class="cd-hide-sm">${esc(store.audienceName(x.audience))}</td>
            <td>${statusBadge(x)} <small class="cd-muted">${x.status === "sent" ? fmtShort(x.at) : x.status === "scheduled" ? fmtShort(x.at) + " " + new Date(x.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "edited " + ago(x.at)}</small></td>
            <td class="cd-hide-sm num">${x.status === "sent" ? fmtNum(x.recipients) : "—"}</td>
            <td class="num">${x.status === "sent" ? pct(x.opens, x.recipients) + "%" : "—"}</td>
            <td class="cd-hide-sm num">${x.status === "sent" ? pct(x.clicks, x.recipients) + "%" : "—"}</td>
          </tr>`,
          )
          .join("")}</tbody>
      </table>
    </div>`;
  el.querySelector("[data-new]").addEventListener("click", () => newCampaign(ctx));
  el.querySelectorAll("[data-report]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      report(ctx, a.dataset.report);
    }),
  );
  if (m && m.status === "sent") report(ctx, m.id);
}

function report(ctx, id) {
  ctx.openDrawer(() => {
    const m = store.campaignById(id);
    const rows = [
      ["Delivered", m.recipients],
      ["Opened", m.opens],
      ["Clicked", m.clicks],
    ];
    return `
      <header class="cd-drawer__head"><div><h2>${esc(m.name)}</h2><p>${esc(m.subject)}</p></div><button type="button" class="cd-x" data-close aria-label="Close" data-autofocus>×</button></header>
      <dl class="cd-facts"><div><dt>Sent</dt><dd>${fmtDate(m.at)}</dd></div><div><dt>Audience</dt><dd>${esc(store.audienceName(m.audience))}</dd></div></dl>
      <section class="cd-drawer__sec"><h3>Results</h3>
        <ul class="cd-hbars">${rows.map(([l, v]) => `<li><span class="cd-hbars__label">${l}</span><span class="cd-hbars__track"><span style="width:${pct(v, m.recipients)}%"></span></span><span class="cd-hbars__value">${fmtNum(v)} <small>${pct(v, m.recipients)}%</small></span></li>`).join("")}</ul>
      </section>`;
  });
}

function composer(el, ctx, m) {
  ctx.live = false;
  const s = store.get();
  const audiences = [
    ["all", "All subscribers"],
    ...LISTS.map((l) => [l.id, l.name]),
    ...s.segments.map((sg) => [sg.id, "Segment: " + sg.name]),
  ];
  const sample = s.contacts.find((c) => c.status === "subscribed" && c.first) || { first: "Simone" };
  const fill = (t) => esc(t).replace(/\{first name\}/gi, esc(sample.first));
  el.innerHTML = `
    ${head(m.name || "Untitled update", `<a class="cd-link" href="#campaigns">← All campaigns</a>`)}
    <div class="cd-compose">
      <form class="cd-form cd-card" data-compose>
        <label>Campaign name <small>(only you see this)</small><input name="name" value="${esc(m.name)}" required /></label>
        <label>Subject line<input name="subject" value="${esc(m.subject)}" placeholder="What the vines are doing this month" required /></label>
        <label>Preview text <small>(shown after the subject in inboxes)</small><input name="preheader" value="${esc(m.preheader)}" /></label>
        <label>Send to<select name="audience">${audiences.map(([v, l]) => `<option value="${v}" ${m.audience === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
        <p class="cd-muted" data-reach></p>
        <label>Message<textarea name="body" rows="11">${esc(m.body)}</textarea></label>
        <p class="cd-muted">Type <code>{first name}</code> and each person sees their own name. An unsubscribe link is added automatically.</p>
        <footer class="cd-compose__foot">
          <button type="button" class="cd-btn cd-btn--ghost" data-save>Save draft</button>
          <button type="button" class="cd-btn cd-btn--ghost" data-test>Send a test</button>
          <button type="button" class="cd-btn cd-btn--ghost" data-schedule>Schedule</button>
          <button type="submit" class="cd-btn">Send now</button>
          <button type="button" class="cd-link cd-link--danger" data-discard>Delete draft</button>
        </footer>
      </form>
      <aside class="cd-preview" aria-label="Email preview">
        <p class="cd-preview__label">Preview as ${esc(sample.first)}</p>
        <div class="cd-inbox"><strong data-pv-from>${esc(s.business.name)}</strong><span data-pv-subject></span><small data-pv-pre></small></div>
        <article class="cd-email">
          <img src="mc/crest.svg" alt="" width="600" height="640" />
          <h2 data-pv-title></h2>
          <div data-pv-body></div>
          <a class="cd-email__btn">Visit Mahogany Chappelle</a>
          <footer>You are receiving this because you joined the first pour. <u>Unsubscribe</u></footer>
        </article>
      </aside>
    </div>`;

  const form = el.querySelector("[data-compose]");
  const read = () => {
    const d = new FormData(form);
    return { ...m, name: d.get("name").trim() || "Untitled update", subject: d.get("subject").trim(), preheader: d.get("preheader").trim(), audience: d.get("audience"), body: d.get("body") };
  };
  const paint = () => {
    const v = read();
    const n = store.audience(v.audience).length;
    el.querySelector("[data-reach]").textContent = `${fmtNum(n)} subscribed ${n === 1 ? "person" : "people"} will get this.`;
    el.querySelector("[data-pv-subject]").textContent = v.subject || "Subject line";
    el.querySelector("[data-pv-pre]").textContent = v.preheader || v.body.replace(/\{first name\}/gi, sample.first).slice(0, 80);
    el.querySelector("[data-pv-title]").textContent = v.subject || "Subject line";
    el.querySelector("[data-pv-body]").innerHTML = fill(v.body)
      .split(/\n{2,}/)
      .map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`)
      .join("");
  };
  paint();
  form.addEventListener("input", paint);

  const persist = (patch = {}) => store.saveCampaign({ ...read(), at: Date.now(), ...patch });
  el.querySelector("[data-save]").addEventListener("click", () => {
    persist();
    ctx.toast("Draft saved", read().name);
  });
  el.querySelector("[data-test]").addEventListener("click", () => {
    persist();
    ctx.toast("Test sent", `A test went to ${s.business.replyTo} (demo: no email sent)`, { kind: "campaign" });
  });
  el.querySelector("[data-discard]").addEventListener("click", () => {
    store.deleteCampaign(m.id);
    ctx.toast("Draft deleted", m.name);
    ctx.go("#campaigns");
  });
  el.querySelector("[data-schedule]").addEventListener("click", () => {
    if (!form.reportValidity()) return;
    const soon = new Date(Date.now() + 2 * 60000);
    const local = new Date(soon.getTime() - soon.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    ctx.openModal(`
      <form class="cd-form" data-when>
        <header class="cd-modal__head"><h2>Schedule “${esc(read().name)}”</h2><button type="button" class="cd-x" data-close aria-label="Close">×</button></header>
        <label>Send on<input type="datetime-local" name="when" value="${local}" min="${local}" required data-autofocus /></label>
        <p class="cd-muted">Try a time two minutes from now: keep the portal open and watch it go out.</p>
        <footer class="cd-modal__foot"><button type="button" class="cd-btn cd-btn--ghost" data-close>Cancel</button><button class="cd-btn">Schedule</button></footer>
      </form>`);
    ctx.modal.querySelector("[data-when]").addEventListener("submit", (e) => {
      e.preventDefault();
      const at = new Date(new FormData(e.target).get("when")).getTime();
      persist({ status: "scheduled", at });
      ctx.closeModal();
      ctx.toast("Campaign scheduled", `“${read().name}” goes out ${fmtShort(at)} at ${new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`, { kind: "campaign" });
      ctx.go("#campaigns");
    });
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = read();
    const n = store.audience(v.audience).length;
    ctx.openModal(`
      <div class="cd-form">
        <header class="cd-modal__head"><h2>Send to ${fmtNum(n)} people?</h2></header>
        <p><strong>${esc(v.subject)}</strong><br />to ${esc(store.audienceName(v.audience))}. This is a demo, so no email leaves this browser.</p>
        <footer class="cd-modal__foot"><button type="button" class="cd-btn cd-btn--ghost" data-close>Not yet</button><button type="button" class="cd-btn" data-yes data-autofocus>Send now</button></footer>
      </div>`);
    ctx.modal.querySelector("[data-yes]").addEventListener("click", () => {
      persist();
      store.sendCampaign(m.id);
      ctx.closeModal();
      ctx.toast("Sending", `“${v.name}” is on its way to ${fmtNum(n)} people`, { kind: "campaign" });
      ctx.go("#campaigns");
    });
  });
}

// =====================================================================
// Partners
// =====================================================================
export function partners(el, ctx, param) {
  const s = store.get();
  const tab = ctx.ptab || "open";
  const shown = s.partners.filter((p) => (tab === "open" ? p.status === "new" || p.status === "talking" : tab === "all" ? true : p.status === tab));
  const n = (st) => s.partners.filter((p) => p.status === st).length;
  const tabs = [
    ["open", "Open", n("new") + n("talking")],
    ["active", "Active", n("active")],
    ["declined", "Declined", n("declined")],
    ["all", "All", s.partners.length],
  ];
  const tone = { new: "gold", talking: "", active: "good", declined: "muted" };
  el.innerHTML = `
    ${head("Partners", "Wineries, suppliers, venues and collaborators who applied through the website.")}
    <div class="cd-filters" role="group" aria-label="Show partners">${tabs.map(([k, l, c]) => `<button type="button" class="cd-chip ${tab === k ? "is-on" : ""}" aria-pressed="${tab === k}" data-tab="${k}">${l} <span>${c}</span></button>`).join("")}</div>
    <div class="cd-tablewrap">
      <table class="cd-table">
        <thead><tr><th>Company</th><th class="cd-hide-sm">Type</th><th class="cd-hide-sm">Contact</th><th>Status</th><th class="cd-hide-sm num">Applied</th></tr></thead>
        <tbody>${shown
          .map(
            (p) => `<tr>
            <td><button type="button" class="cd-person" data-open="${p.id}"><span><strong>${esc(p.company)}</strong><small>${esc(p.country || "")}</small></span></button></td>
            <td class="cd-hide-sm">${esc(p.type)}</td>
            <td class="cd-hide-sm">${esc(p.contact)}</td>
            <td>${badge(PARTNER_STATUSES.find((x) => x.id === p.status).name, tone[p.status])}</td>
            <td class="cd-hide-sm num">${fmtShort(p.created)}</td></tr>`,
          )
          .join("")}</tbody>
      </table>
      ${shown.length ? "" : `<p class="cd-empty">Nothing here.</p>`}
    </div>`;
  el.querySelectorAll("[data-tab]").forEach((b) =>
    b.addEventListener("click", () => {
      ctx.ptab = b.dataset.tab;
      partners(el, ctx);
    }),
  );
  el.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => ctx.go("#partners/" + b.dataset.open)));
  if (param && store.partnerById(param) && ctx.drawerFor !== param) {
    ctx.drawerFor = param;
    openPartner(ctx, param);
  }
  if (!param) ctx.drawerFor = null;
}

function openPartner(ctx, id) {
  const render = () => {
    const p = store.partnerById(id);
    return `
      <header class="cd-drawer__head"><div><h2>${esc(p.company)}</h2><p>${esc(p.type)}${p.country ? " · " + esc(p.country) : ""}</p></div><button type="button" class="cd-x" data-close aria-label="Close" data-autofocus>×</button></header>
      <dl class="cd-facts"><div><dt>Contact</dt><dd>${esc(p.contact)}</dd></div><div><dt>Email</dt><dd>${esc(p.email)}</dd></div><div><dt>Applied</dt><dd>${fmtDate(p.created)}</dd></div></dl>
      <section class="cd-drawer__sec"><h3>Their message</h3><blockquote class="cd-quote">${esc(p.message) || "—"}</blockquote></section>
      <section class="cd-drawer__sec"><h3>Status</h3>
        <div class="cd-seg-buttons" role="group" aria-label="Partner status">${PARTNER_STATUSES.map((st) => `<button type="button" class="cd-chip ${p.status === st.id ? "is-on" : ""}" aria-pressed="${p.status === st.id}" data-status="${st.id}">${st.name}</button>`).join("")}</div>
      </section>
      <section class="cd-drawer__sec"><h3>Reply</h3>
        <form class="cd-note-form" data-reply><label class="cd-sr" for="cd-reply">Reply</label><textarea id="cd-reply" rows="3">Hello ${esc(p.contact.split(" ")[0])},\n\nThank you for reaching out. I would love to set up a call.\n\nChudney</textarea><button class="cd-btn cd-btn--sm">Send reply</button></form>
      </section>
      <section class="cd-drawer__sec"><h3>Notes</h3>
        <form class="cd-note-form" data-note-form><label class="cd-sr" for="cd-pnote">Add a note</label><textarea id="cd-pnote" rows="2" placeholder="Call booked for Tuesday…"></textarea><button class="cd-btn cd-btn--sm">Add note</button></form>
        ${p.notes.length ? `<ul class="cd-notes-list">${p.notes.map((n) => `<li><p>${esc(n.text)}</p><time>${ago(n.at)}</time></li>`).join("")}</ul>` : ""}
      </section>`;
  };
  ctx.openDrawer(render);
  const bind = () => {
    const d = ctx.drawer;
    d.querySelectorAll("[data-status]").forEach((b) =>
      b.addEventListener("click", () => {
        store.setPartnerStatus(id, b.dataset.status);
        ctx.refreshDrawer();
        bind();
      }),
    );
    d.querySelector("[data-note-form]").addEventListener("submit", (e) => {
      e.preventDefault();
      const t = d.querySelector("#cd-pnote").value.trim();
      if (!t) return;
      store.addNote(id, t);
      ctx.refreshDrawer();
      bind();
    });
    d.querySelector("[data-reply]").addEventListener("submit", (e) => {
      e.preventDefault();
      const p = store.partnerById(id);
      store.addNote(id, "Replied by email");
      if (p.status === "new") store.setPartnerStatus(id, "talking");
      ctx.toast("Reply sent", `To ${p.contact} at ${p.company} (demo: no email sent)`, { kind: "partner" });
      ctx.refreshDrawer();
      bind();
    });
  };
  bind();
}

// =====================================================================
// Settings
// =====================================================================
export function settings(el, ctx) {
  ctx.live = false;
  const s = store.get();
  const p = s.prefs;
  const perm = "Notification" in window ? Notification.permission : "unsupported";
  const toggle = (key, label, hint) => `<label class="cd-switch cd-switch--row"><input type="checkbox" data-pref="${key}" ${p[key] ? "checked" : ""} /><span><strong>${label}</strong><small>${hint}</small></span></label>`;
  el.innerHTML = `
    ${head("Settings")}
    <div class="cd-grid cd-grid--settings">
      <form class="cd-card cd-form" data-biz>
        <header class="cd-card__head"><h2>Business details</h2></header>
        <label>Business name<input name="name" value="${esc(s.business.name)}" required /></label>
        <label>Your first name <small>(used in greetings)</small><input name="owner" value="${esc(s.business.owner)}" required /></label>
        <label>Reply-to email<input name="replyTo" type="email" value="${esc(s.business.replyTo)}" required /></label>
        <label>WhatsApp number<input name="whatsapp" value="${esc(s.business.whatsapp)}" /></label>
        <footer><button class="cd-btn">Save details</button></footer>
      </form>
      <section class="cd-card">
        <header class="cd-card__head"><h2>Notifications</h2></header>
        ${toggle("signup", "New sign-ups", "Someone joins the first pour")}
        ${toggle("partner", "Partner applications", "A winery, supplier or venue applies")}
        ${toggle("member", "Founding members", "Someone accepts founding membership")}
        ${toggle("campaign", "Campaign results", "Delivery and open rates")}
        ${toggle("desktop", "Desktop alerts", perm === "denied" ? "Blocked in this browser's settings" : perm === "unsupported" ? "Not available in this browser" : "Show alerts when this tab is in the background")}
        <hr />
        ${toggle("live", "Demo: simulate live activity", "New sign-ups and applications arrive every half minute or so")}
      </section>
      <section class="cd-card">
        <header class="cd-card__head"><h2>Your data</h2></header>
        <p class="cd-muted">Everything belongs to you and can leave with you at any time.</p>
        <div class="cd-stack">
          <button type="button" class="cd-btn cd-btn--ghost" data-exp-contacts>Download all contacts (CSV)</button>
          <button type="button" class="cd-btn cd-btn--ghost" data-exp-partners>Download partners (CSV)</button>
        </div>
        <hr />
        <p class="cd-muted"><strong>Try the live link:</strong> open <a href="bottle.html#first-pour" target="_blank" rel="noopener">the website</a> in another tab, sign up, and watch it arrive here.</p>
        <button type="button" class="cd-link cd-link--danger" data-reset>Reset demo data</button>
      </section>
    </div>`;

  el.querySelector("[data-biz]").addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    store.setBusiness(d);
    ctx.toast("Details saved", "Your business details are up to date");
  });
  el.querySelectorAll("[data-pref]").forEach((cb) =>
    cb.addEventListener("change", async () => {
      if (cb.dataset.pref === "desktop" && cb.checked) {
        if (!("Notification" in window)) return (cb.checked = false);
        const r = await Notification.requestPermission();
        if (r !== "granted") {
          cb.checked = false;
          ctx.toast("Desktop alerts are off", "The browser did not allow notifications");
          return;
        }
      }
      store.setPref(cb.dataset.pref, cb.checked);
    }),
  );
  el.querySelector("[data-exp-contacts]").addEventListener("click", () => {
    downloadCsv("mahogany-chappelle-contacts.csv", [
      ["First name", "Last name", "Email", "City", "Region", "Source", "Joined", "Status", "Lists", "Membership"],
      ...s.contacts.map((c) => [c.first, c.last, c.email, c.city, c.region, c.source, new Date(c.created).toISOString().slice(0, 10), c.status, c.lists.map(listName).join("; "), c.member ? stageName(c.member.stage) : ""]),
    ]);
    ctx.toast("Export ready", `${s.contacts.length} contacts saved as a CSV file`);
  });
  el.querySelector("[data-exp-partners]").addEventListener("click", () => {
    downloadCsv("mahogany-chappelle-partners.csv", [["Company", "Type", "Country", "Contact", "Email", "Status", "Applied", "Message"], ...s.partners.map((x) => [x.company, x.type, x.country, x.contact, x.email, x.status, new Date(x.created).toISOString().slice(0, 10), x.message])]);
    ctx.toast("Export ready", `${s.partners.length} partners saved as a CSV file`);
  });
  el.querySelector("[data-reset]").addEventListener("click", () => {
    ctx.openModal(`
      <div class="cd-form">
        <header class="cd-modal__head"><h2>Reset the demo?</h2></header>
        <p>Contacts, campaigns and settings go back to the sample data.</p>
        <footer class="cd-modal__foot"><button type="button" class="cd-btn cd-btn--ghost" data-close data-autofocus>Cancel</button><button type="button" class="cd-btn cd-btn--danger" data-yes>Reset</button></footer>
      </div>`);
    ctx.modal.querySelector("[data-yes]").addEventListener("click", () => {
      ctx.closeModal();
      store.reset();
      ctx.toast("Demo reset", "Sample data restored");
      settings(el, ctx);
    });
  });
}
