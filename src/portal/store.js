// Portal state: one object, saved to localStorage, with small named actions.
// Views subscribe and re-render; nothing here touches the DOM.
import { seed, LISTS, WINES } from "./data.js";

const KEY = "mc-portal-v1";
const subs = new Set();
let state = load();

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.version === 1) return saved;
  } catch {
    /* fall through to fresh data */
  }
  return seed();
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode: the demo still works for this visit */
  }
}

export const get = () => state;
export function subscribe(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}
function commit(event) {
  save();
  subs.forEach((fn) => fn(event));
}

export function reset() {
  state = seed();
  commit({ type: "reset" });
}

// ---------- Notifications ----------
let notifyHook = null;
export const onNotify = (fn) => (notifyHook = fn);

export function notify({ kind, title, text, link }) {
  const pref = { signup: "signup", partner: "partner", member: "member", campaign: "campaign" }[kind];
  const n = { id: "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: Date.now(), kind, title, text, link, read: false };
  state.notifications.unshift(n);
  state.notifications = state.notifications.slice(0, 40);
  commit({ type: "notify" });
  if (!pref || state.prefs[pref]) notifyHook?.(n);
}

export function markAllRead() {
  state.notifications.forEach((n) => (n.read = true));
  commit({ type: "notify" });
}

export function markRead(id) {
  const n = state.notifications.find((x) => x.id === id);
  if (n) n.read = true;
  commit({ type: "notify" });
}

// ---------- Contacts ----------
export const contactById = (id) => state.contacts.find((c) => c.id === id);
export const fullName = (c) => `${c.first} ${c.last}`.trim();

export function addContact(c, { silent = false, via = "Added by hand" } = {}) {
  const existing = state.contacts.find((x) => x.email.toLowerCase() === c.email.toLowerCase());
  if (existing) {
    existing.lists = [...new Set([...existing.lists, ...c.lists])];
    existing.wines = [...new Set([...existing.wines, ...(c.wines || [])])];
    existing.activity.unshift({ at: Date.now(), text: "Signed up again from the website" });
    commit({ type: "contacts" });
    return existing;
  }
  c.activity = c.activity?.length ? c.activity : [{ at: Date.now(), text: via }];
  state.contacts.unshift(c);
  commit({ type: "contacts" });
  if (!silent) {
    notify({ kind: "signup", title: "New sign-up", text: `${fullName(c) || c.email} joined the first pour${c.city ? " from " + c.city : ""}`, link: "#contacts/" + c.id });
  }
  return c;
}

export function updateContact(id, patch, logText) {
  const c = contactById(id);
  if (!c) return;
  Object.assign(c, patch);
  if (logText) c.activity.unshift({ at: Date.now(), text: logText });
  commit({ type: "contacts" });
}

export function toggleList(id, list) {
  const c = contactById(id);
  const on = !c.lists.includes(list);
  c.lists = on ? [...c.lists, list] : c.lists.filter((l) => l !== list);
  const name = LISTS.find((l) => l.id === list)?.name;
  c.activity.unshift({ at: Date.now(), text: on ? `Added to ${name}` : `Removed from ${name}` });
  if (list === "founding-membership" && on && !c.member) c.member = { stage: "waitlist", since: Date.now() };
  commit({ type: "contacts" });
}

export function bulkAddToList(ids, list) {
  const name = LISTS.find((l) => l.id === list)?.name;
  ids.forEach((id) => {
    const c = contactById(id);
    if (c && !c.lists.includes(list)) {
      c.lists.push(list);
      c.activity.unshift({ at: Date.now(), text: `Added to ${name}` });
    }
  });
  commit({ type: "contacts" });
}

export function addNote(id, text) {
  const c = contactById(id) || partnerById(id);
  c.notes.unshift({ at: Date.now(), text });
  commit({ type: "contacts" });
}

export function deleteContact(id) {
  state.contacts = state.contacts.filter((c) => c.id !== id);
  commit({ type: "contacts" });
}

// ---------- Members ----------
const STAGE_TEXT = { waitlist: "Moved back to the waitlist", invited: "Invited to founding membership", founding: "Became a founding member", active: "Membership active" };

export function setStage(id, stage) {
  const c = contactById(id);
  c.member = { stage, since: Date.now() };
  if (!c.lists.includes("founding-membership")) c.lists.push("founding-membership");
  c.activity.unshift({ at: Date.now(), text: STAGE_TEXT[stage] });
  commit({ type: "contacts" });
  if (stage === "founding") notify({ kind: "member", title: "New founding member", text: `${fullName(c)} accepted founding membership`, link: "#members" });
}

export function inviteAll(ids) {
  ids.forEach((id) => {
    const c = contactById(id);
    c.member = { stage: "invited", since: Date.now() };
    c.activity.unshift({ at: Date.now(), text: STAGE_TEXT.invited });
  });
  commit({ type: "contacts" });
}

// ---------- Partners ----------
export const partnerById = (id) => state.partners.find((p) => p.id === id);

export function addPartner(p, { silent = false } = {}) {
  state.partners.unshift(p);
  commit({ type: "partners" });
  if (!silent) notify({ kind: "partner", title: "Partner application", text: `${p.company} (${p.type.toLowerCase()}) would like to talk`, link: "#partners/" + p.id });
}

export function setPartnerStatus(id, status) {
  const p = partnerById(id);
  p.status = status;
  p.notes.unshift({ at: Date.now(), text: `Status changed to ${status}` });
  commit({ type: "partners" });
}

// ---------- Audiences ----------
export function audienceName(id) {
  return LISTS.find((l) => l.id === id)?.name || state.segments.find((s) => s.id === id)?.name || "All subscribers";
}

export function matches(c, rule) {
  if (c.status !== "subscribed") return false;
  if (rule.list && !c.lists.includes(rule.list)) return false;
  if (rule.wine && !c.wines.includes(rule.wine)) return false;
  if (rule.region && c.region !== rule.region) return false;
  if (rule.days && Date.now() - c.created > rule.days * 86400000) return false;
  if (rule.stage && c.member?.stage !== rule.stage) return false;
  return true;
}

export function audience(id) {
  if (id === "all") return state.contacts.filter((c) => c.status === "subscribed");
  const seg = state.segments.find((s) => s.id === id);
  if (seg) return state.contacts.filter((c) => matches(c, seg.rule));
  return state.contacts.filter((c) => matches(c, { list: id }));
}

export function addSegment(name, rule) {
  const s = { id: "s" + Date.now().toString(36), name, rule, created: Date.now() };
  state.segments.push(s);
  commit({ type: "segments" });
  return s;
}

export function deleteSegment(id) {
  state.segments = state.segments.filter((s) => s.id !== id);
  commit({ type: "segments" });
}

export function describeRule(rule) {
  const parts = [];
  if (rule.list) parts.push("in " + audienceName(rule.list));
  if (rule.wine) parts.push("likes " + WINES[rule.wine]);
  if (rule.region) parts.push("in " + rule.region);
  if (rule.stage) parts.push("member stage: " + rule.stage);
  if (rule.days) parts.push(`joined in the last ${rule.days} days`);
  return parts.length ? parts.join(", ") : "Everyone subscribed";
}

// ---------- Campaigns ----------
export const campaignById = (id) => state.campaigns.find((m) => m.id === id);

export function saveCampaign(m) {
  const i = state.campaigns.findIndex((x) => x.id === m.id);
  if (i >= 0) state.campaigns[i] = m;
  else state.campaigns.unshift(m);
  commit({ type: "campaigns" });
  return m;
}

export function deleteCampaign(id) {
  state.campaigns = state.campaigns.filter((m) => m.id !== id);
  commit({ type: "campaigns" });
}

// Demo sending: marks it sent, then opens and clicks climb over a minute.
export function sendCampaign(id) {
  const m = campaignById(id);
  const people = audience(m.audience);
  m.status = "sent";
  m.at = Date.now();
  m.recipients = people.length;
  m.opens = 0;
  m.clicks = 0;
  people.forEach((c) => c.activity.unshift({ at: Date.now(), text: `Sent “${m.subject}”` }));
  commit({ type: "campaigns" });
  const target = 0.45 + Math.random() * 0.2;
  let step = 0;
  const timer = setInterval(() => {
    const live = campaignById(id);
    if (!live) return clearInterval(timer);
    step++;
    const k = 1 - Math.pow(1 - step / 12, 2);
    live.opens = Math.round(live.recipients * target * k);
    live.clicks = Math.round(live.opens * 0.3);
    commit({ type: "campaigns-progress" });
    if (step === 4) notify({ kind: "campaign", title: "Campaign delivered", text: `“${live.name}” went to ${live.recipients} people. Opens are coming in.`, link: "#campaigns" });
    if (step >= 12) {
      clearInterval(timer);
      notify({ kind: "campaign", title: "Campaign results", text: `“${live.name}” reached ${Math.round(target * 100)}% opens`, link: "#campaigns" });
    }
  }, 5000);
}

export function setPref(key, value) {
  state.prefs[key] = value;
  commit({ type: "prefs" });
}

export function setBusiness(patch) {
  Object.assign(state.business, patch);
  commit({ type: "business" });
}

// ---------- Website hand-off ----------
// Turns the site's FluentCRM-shaped record (toCrm) into a portal contact.
export function fromWebsite(rec) {
  const now = rec.at || Date.now();
  if (rec.list === "partners") {
    addPartner({
      id: "p" + now.toString(36),
      company: rec.company,
      type: (rec.tags.find((t) => t.startsWith("partner:")) || "partner:partner").split(":")[1].replace(/^./, (x) => x.toUpperCase()),
      country: "",
      contact: rec.full_name,
      email: rec.email,
      status: "new",
      created: now,
      message: rec.custom_fields?.message || "",
      notes: [],
    });
    return;
  }
  const wines = rec.tags.filter((t) => t.startsWith("interest:")).map((t) => t.split(":")[1]);
  const interests = rec.tags.filter((t) => !t.includes(":") && t !== "interest");
  const lists = ["first-pour", ...interests.filter((t) => LISTS.some((l) => l.id === t))];
  if (wines.includes("mansfield")) lists.push("mansfield");
  addContact(
    {
      id: "c" + now.toString(36),
      first: rec.first_name || "",
      last: "",
      email: rec.email,
      city: "",
      region: "",
      source: "Website",
      created: now,
      lists: [...new Set(lists)],
      wines,
      status: rec.custom_fields?.marketing_consent ? "subscribed" : "unsubscribed",
      member: lists.includes("founding-membership") ? { stage: "waitlist", since: now } : null,
      notes: [],
      activity: [{ at: now, text: "Signed up on the website" }],
    },
    { via: "Signed up on the website" },
  );
}
