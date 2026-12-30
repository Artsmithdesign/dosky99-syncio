// Hand-off between the public site and the owner portal in the demo.
// The site drops each sign-up here (as the FluentCRM-shaped record from
// toCrm); the portal picks it up, at once if it is open in another tab.
// In the WordPress build this is replaced by a POST to the site's own API.

const KEY = "mc-crm-inbox";
const CHANNEL = "mc-crm";

export function pushToInbox(record) {
  const item = { ...record, at: Date.now() };
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    list.push(item);
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage blocked: the demo portal simply will not see it */
  }
  try {
    const ch = new BroadcastChannel(CHANNEL);
    ch.postMessage(item);
    ch.close();
  } catch {
    /* older browsers: the portal reads the inbox on its next load */
  }
}

export function drainInbox() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    localStorage.removeItem(KEY);
    return list;
  } catch {
    return [];
  }
}

export function listenInbox(fn) {
  let ch;
  try {
    ch = new BroadcastChannel(CHANNEL);
    ch.onmessage = () => fn(drainInbox());
  } catch {
    /* no live hand-off */
  }
  return () => ch?.close();
}
