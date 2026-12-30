// Demo data for the owner portal. Seeded, so every visitor sees the same
// believable book of contacts; dates are relative to today so it feels live.
// Every email is on an example.* domain: nothing here is a real person.

export const LISTS = [
  { id: "first-pour", name: "First pour interest", note: "Everyone waiting for the first release" },
  { id: "founding-membership", name: "Founding membership", note: "Asked about membership" },
  { id: "south-africa-2027", name: "South Africa journey", note: "2–11 December 2027" },
  { id: "tastings", name: "Tastings and events", note: "Classes and evenings" },
  { id: "mansfield", name: "Mansfield Merlot", note: "Waiting for the first Mansfield red" },
];

export const WINES = {
  sparkling: "Brut Sparkling",
  chardonnay: "Chardonnay",
  rose: "Rosé",
  moscato: "Moscato",
  dessert: "Dessert Wine",
  mansfield: "Mansfield Merlot",
};

export const STAGES = [
  { id: "waitlist", name: "Waitlist", note: "Asked about founding membership" },
  { id: "invited", name: "Invited", note: "Invitation sent" },
  { id: "founding", name: "Founding member", note: "Accepted, first in line" },
  { id: "active", name: "Active", note: "Opens with the first release" },
];

export const PARTNER_STATUSES = [
  { id: "new", name: "New" },
  { id: "talking", name: "In talks" },
  { id: "active", name: "Active" },
  { id: "declined", name: "Declined" },
];

const FIRST = ["Aaliyah", "Simone", "Keisha", "Danielle", "Monique", "Tasha", "Nia", "Imani", "Jasmine", "Brianna", "Ayesha", "Latoya", "Renee", "Crystal", "Erica", "Tiana", "Naomi", "Gabrielle", "Kendra", "Alicia", "Jada", "Maya", "Zora", "Camille", "Adaeze", "Thandi", "Lerato", "Nomvula", "Ingrid", "Sofia", "Priya", "Grace", "Olivia", "Marcus", "Andre", "Darnell", "Jerome", "Malik", "Terrence", "Curtis", "Robin", "Yvette", "Felicia", "Shanice", "Ebony", "Kimberly", "Patrice", "Lorraine", "Vanessa", "Dominique"];
const LAST = ["Johnson", "Williams", "Brown", "Jackson", "Harris", "Robinson", "Walker", "Young", "Allen", "King", "Wright", "Scott", "Green", "Baker", "Adams", "Nelson", "Carter", "Mitchell", "Turner", "Phillips", "Campbell", "Parker", "Evans", "Edwards", "Collins", "Stewart", "Morris", "Rogers", "Reed", "Cook", "Bell", "Murphy", "Bailey", "Rivera", "Cooper", "Richardson", "Cox", "Howard", "Ward", "Okafor", "Mokoena", "Dlamini", "Nkosi", "Mensah", "Boateng", "Diallo", "Hughes", "Price", "Sanders", "Bennett"];
const PLACES = [
  ["Atlanta", "GA"], ["Houston", "TX"], ["Charlotte", "NC"], ["Washington", "DC"], ["Chicago", "IL"],
  ["Los Angeles", "CA"], ["New York", "NY"], ["Dallas", "TX"], ["Baltimore", "MD"], ["Oakland", "CA"],
  ["Detroit", "MI"], ["Philadelphia", "PA"], ["Memphis", "TN"], ["New Orleans", "LA"], ["Raleigh", "NC"],
  ["Brooklyn", "NY"], ["Silver Spring", "MD"], ["Columbus", "OH"], ["Nashville", "TN"], ["Miami", "FL"],
  ["Cape Town", "ZA"], ["Johannesburg", "ZA"], ["London", "UK"], ["Toronto", "ON"],
];
const SOURCES = ["Website", "Website", "Website", "Instagram", "Instagram", "Event", "Referral", "Facebook"];
const DOMAINS = ["example.com", "example.net", "example.org"];

const PARTNERS = [
  ["Blue Gum Hill Wines", "Winery", "South Africa", "We make Pinotage and Chenin in the Breede valley and are looking for a US partner brand."],
  ["Three Sisters Cellar Co.", "Winery", "South Africa", "Family-owned, Black-owned winery near Paarl. Would love to talk about the Merlot."],
  ["Oakline Cooperage", "Supplier", "United States", "Barrels and barrel alternatives for small red programs."],
  ["The Gilded Glass", "Venue", "United States", "Wine bar in Atlanta. Interested in a launch tasting."],
  ["Harbor & Vine Market", "Retailer", "United States", "Neighborhood bottle shop, three locations."],
  ["Kopje Ridge Estate", "Winery", "South Africa", "Estate in Stellenbosch with a hospitality team for the December journey."],
  ["Paper Crown Studio", "Collaborator", "United States", "Label printing and foil work for limited releases."],
  ["Sable Supper Club", "Venue", "United States", "Pop-up dinners in DC; pairing menus for new releases."],
];

const CAMPAIGNS = [
  { name: "Welcome to the first pour", subject: "Your place is saved", list: "first-pour", daysAgo: 62, open: 0.58, click: 0.17 },
  { name: "Meet the founder", subject: "A family name, poured with patience", list: "first-pour", daysAgo: 34, open: 0.51, click: 0.12 },
  { name: "South Africa journey: first look", subject: "Ten days in the winelands, December 2027", list: "south-africa-2027", daysAgo: 12, open: 0.66, click: 0.29 },
];

// Small seeded random generator (mulberry32).
function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86400000;

export function seed(now = Date.now()) {
  const r = rng(1979);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const contacts = [];
  const used = new Set();
  const COUNT = 164;

  for (let i = 0; i < COUNT; i++) {
    let first, last;
    do {
      first = pick(FIRST);
      last = pick(LAST);
    } while (used.has(first + last));
    used.add(first + last);
    // Growth: more sign-ups recently (skewed toward 0 days ago), over ~120 days.
    const age = Math.floor(120 * Math.pow(r(), 1.7));
    const created = now - age * DAY - Math.floor(r() * DAY);
    const [city, region] = pick(PLACES);
    const lists = ["first-pour"];
    if (r() < 0.38) lists.push("founding-membership");
    if (r() < (region === "ZA" ? 0.1 : 0.22)) lists.push("south-africa-2027");
    if (r() < 0.3) lists.push("tastings");
    const wines = Object.keys(WINES).filter(() => r() < 0.28);
    if (wines.includes("mansfield")) lists.push("mansfield");
    const unsub = r() < 0.04;
    const c = {
      id: "c" + (1000 + i),
      first,
      last,
      email: `${first}.${last}`.toLowerCase() + (r() < 0.3 ? Math.floor(r() * 90 + 10) : "") + "@" + pick(DOMAINS),
      city,
      region,
      source: pick(SOURCES),
      created,
      lists,
      wines,
      status: unsub ? "unsubscribed" : "subscribed",
      member: null,
      notes: [],
      activity: [{ at: created, text: "Joined the first pour" }],
    };
    if (lists.includes("founding-membership")) {
      const roll = r();
      const stage = age > 50 && roll < 0.35 ? "founding" : age > 20 && roll < 0.6 ? "invited" : "waitlist";
      c.member = { stage, since: created + DAY * Math.floor(r() * Math.min(age, 20)) };
      if (stage !== "waitlist") c.activity.push({ at: c.member.since, text: "Invited to founding membership" });
      if (stage === "founding") c.activity.push({ at: c.member.since + DAY, text: "Became a founding member" });
    }
    contacts.push(c);
  }

  const partners = PARTNERS.map(([company, type, country, message], i) => {
    const created = now - Math.floor((i * 9 + r() * 6) * DAY);
    const status = i < 3 ? "new" : i < 6 ? "talking" : i === 6 ? "active" : "declined";
    const [f, l] = [pick(FIRST), pick(LAST)];
    return {
      id: "p" + (100 + i),
      company,
      type,
      country,
      contact: `${f} ${l}`,
      email: `${f}.${l}`.toLowerCase() + "@" + pick(DOMAINS),
      status: i === 7 ? "declined" : status,
      created,
      message,
      notes: [],
    };
  });

  const sizeOf = (list) => contacts.filter((c) => c.lists.includes(list) && c.status === "subscribed").length;
  const campaigns = CAMPAIGNS.map((k, i) => {
    const recipients = Math.round(sizeOf(k.list) * 0.82);
    return {
      id: "m" + (10 + i),
      name: k.name,
      subject: k.subject,
      preheader: "",
      audience: k.list,
      body: "",
      status: "sent",
      at: now - k.daysAgo * DAY,
      recipients,
      opens: Math.round(recipients * k.open),
      clicks: Math.round(recipients * k.click),
    };
  });
  campaigns.push({
    id: "m20",
    name: "Harvest notes",
    subject: "What the vines are doing this month",
    preheader: "A short note from Chudney",
    audience: "first-pour",
    body:
      "Hello {first name},\n\nThe vines are resting and so are we, for a moment. Here is what is happening on the way to the first pour.\n\nWith gratitude,\nChudney",
    status: "draft",
    at: now - 2 * DAY,
    recipients: 0,
    opens: 0,
    clicks: 0,
  });

  const notifications = [
    { id: "n1", at: now - 40 * 60000, kind: "signup", title: "New sign-up", text: `${contacts[0].first} ${contacts[0].last} joined the first pour`, read: false, link: "#contacts/" + contacts[0].id },
    { id: "n2", at: now - 5 * 3600000, kind: "partner", title: "Partner application", text: `${partners[0].company} would like to talk`, read: false, link: "#partners/" + partners[0].id },
    { id: "n3", at: now - 26 * 3600000, kind: "campaign", title: "Campaign results", text: `“${campaigns[2].name}” reached ${Math.round((campaigns[2].opens / campaigns[2].recipients) * 100)}% opens`, read: true, link: "#campaigns" },
  ];

  return {
    version: 1,
    seededAt: now,
    business: { name: "Mahogany Chappelle", owner: "Chudney", replyTo: "hello@example.com", whatsapp: "+1 555 0100" },
    prefs: { signup: true, partner: true, member: true, campaign: true, live: true, desktop: false },
    contacts: contacts.sort((a, b) => b.created - a.created),
    partners,
    campaigns,
    segments: [],
    notifications,
  };
}

// Random new arrivals for the live demo.
export function randomContact(now = Date.now()) {
  const r = Math.random;
  const pick = (a) => a[Math.floor(r() * a.length)];
  const first = pick(FIRST);
  const last = pick(LAST);
  const [city, region] = pick(PLACES);
  const lists = ["first-pour"];
  if (r() < 0.45) lists.push("founding-membership");
  if (r() < 0.25) lists.push("south-africa-2027");
  const wines = Object.keys(WINES).filter(() => r() < 0.3);
  if (wines.includes("mansfield")) lists.push("mansfield");
  return {
    id: "c" + now.toString(36),
    first,
    last,
    email: `${first}.${last}`.toLowerCase() + Math.floor(r() * 90 + 10) + "@" + pick(DOMAINS),
    city,
    region,
    source: pick(SOURCES),
    created: now,
    lists,
    wines,
    status: "subscribed",
    member: lists.includes("founding-membership") ? { stage: "waitlist", since: now } : null,
    notes: [],
    activity: [{ at: now, text: "Joined the first pour" }],
  };
}

export function randomPartner(now = Date.now()) {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const names = ["Fynbos Lane Vineyards", "Cork & Crown Events", "Velvet Hour Lounge", "Southern Table Grocers", "Riverbend Bottle Co."];
  const types = ["Winery", "Venue", "Venue", "Retailer", "Retailer"];
  const i = Math.floor(Math.random() * names.length);
  const [f, l] = [pick(FIRST), pick(LAST)];
  return {
    id: "p" + now.toString(36),
    company: names[i],
    type: types[i],
    country: i === 0 ? "South Africa" : "United States",
    contact: `${f} ${l}`,
    email: `${f}.${l}`.toLowerCase() + "@" + pick(DOMAINS),
    status: "new",
    created: now,
    message: "Found you on Instagram and would love to talk about working together.",
    notes: [],
  };
}
