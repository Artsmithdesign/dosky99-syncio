// First-pour sign-up: a three-step guest path and a one-step partner path.
// The markup is server-rendered; this only moves between steps, validates,
// and shapes the answers into what FluentCRM will store (see toCrm).

const WINE_NAMES = {
  sparkling: "Brut Sparkling",
  chardonnay: "Chardonnay",
  rose: "Rosé",
  moscato: "Moscato",
  dessert: "Dessert Wine",
  mansfield: "Mansfield Cellars Merlot",
};

const listOf = (items) =>
  items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items.at(-1);

// What the WordPress version sends to FluentCRM: one contact, tags, one list.
export function toCrm(state) {
  const v = state.values;
  if (state.path === "partner") {
    return {
      list: "partners",
      email: v.email,
      full_name: v.name,
      company: v.company,
      tags: ["partner", "partner:" + v.type],
      custom_fields: { partner_status: "new", message: v.message || "" },
    };
  }
  return {
    list: "first-pour",
    email: v.email,
    first_name: v.name || "",
    tags: ["interest", ...v.wines.map((w) => "interest:" + w), ...v.interests],
    custom_fields: { age_confirmed: v.age, marketing_consent: v.consent },
  };
}

export function mountSignup(root, { onSubmit } = {}) {
  const steps = Object.fromEntries(
    [...root.querySelectorAll("[data-step]")].map((el) => [el.dataset.step, el]),
  );
  const switchLine = root.querySelector("[data-switch]");
  const progress = root.querySelector("[data-progress]");
  const AT = { email: 1, wines: 2, about: 3, done: 3 };
  const blank = () => ({
    path: "guest",
    step: "email",
    values: { email: "", age: false, wines: [], name: "", interests: [], consent: false, type: "", company: "", message: "" },
  });
  let state = blank();

  function show(step, focus = true) {
    state.step = step;
    for (const [name, el] of Object.entries(steps)) el.hidden = name !== step;
    switchLine.hidden = step !== "email" && step !== "wines" && step !== "about";
    // Gold progress line: one segment per guest step, full when done.
    progress.hidden = !AT[step];
    progress.dataset.at = AT[step] || 0;
    if (focus) steps[step].querySelector("h3")?.focus();
  }

  function setError(input, message) {
    const err = root.querySelector("#" + input.getAttribute("aria-describedby"));
    if (err) err.textContent = message;
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function check(form) {
    let first = null;
    for (const input of form.querySelectorAll("[required]")) {
      let message = "";
      if (input.type === "checkbox" && !input.checked) {
        message = input.name === "age" ? "Please confirm you are 21 or older." : "Please tick this box so we can write to you.";
      } else if (input.type !== "checkbox" && !input.value.trim()) {
        message = "Please fill this in.";
      } else if (input.type === "email" && !input.validity.valid) {
        message = "Please enter an email address like name@example.com.";
      }
      setError(input, message);
      if (message && !first) first = input;
    }
    first?.focus();
    return !first;
  }

  function read(form) {
    for (const input of form.elements) {
      if (!input.name) continue;
      if (input.type === "checkbox" && (input.name === "wines" || input.name === "interests")) {
        state.values[input.name] = [...form.querySelectorAll(`[name="${input.name}"]:checked`)].map((i) => i.value);
      } else if (input.type === "checkbox") {
        state.values[input.name] = input.checked;
      } else {
        state.values[input.name] = input.value.trim();
      }
    }
  }

  function finish() {
    const v = state.values;
    const title = steps.done.querySelector("[data-done-title]");
    const line = steps.done.querySelector("[data-done-line]");
    if (state.path === "partner") {
      title.textContent = `Thank you, ${v.name}.`;
      line.textContent = `Your introduction for ${v.company} is with us. We will be in touch soon.`;
    } else {
      title.textContent = v.name ? `Your place is saved, ${v.name}.` : "Your place is saved.";
      const wines = v.wines.map((w) => WINE_NAMES[w]);
      line.textContent = wines.length
        ? `We will write the day the ${listOf(wines)} ${wines.length > 1 ? "are" : "is"} ready.`
        : "We will write the day the first bottles are ready.";
    }
    onSubmit?.(toCrm(state));
    show("done");
  }

  const next = { email: "wines", wines: "about" };
  function onFormSubmit(e) {
    const form = e.target.closest("form[data-step]");
    if (!form) return;
    e.preventDefault();
    if (!check(form)) return;
    read(form);
    if (next[form.dataset.step]) show(next[form.dataset.step]);
    else finish();
  }

  const back = { wines: "email", about: "wines" };
  function onClick(e) {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-back")) show(back[state.step]);
    else if (b.hasAttribute("data-partner")) {
      state.path = "partner";
      show("partner");
    } else if (b.hasAttribute("data-guest")) {
      state.path = "guest";
      show("email");
    } else if (b.hasAttribute("data-restart")) {
      for (const form of root.querySelectorAll("form")) form.reset();
      note.hidden = true;
      state = blank();
      show("email");
    }
  }

  root.addEventListener("submit", onFormSubmit);
  root.addEventListener("click", onClick);

  // Links elsewhere on the page ("Ask about membership", "Save a seat")
  // pre-tick their choice, so the visitor lands on step 1 already noted.
  const note = root.querySelector("[data-mc-prefill-note]");
  function onPrefill(e) {
    const link = e.target.closest("[data-mc-prefill]");
    if (!link) return;
    const [field, value] = link.dataset.mcPrefill.split(":");
    if (state.path !== "guest" || state.step === "done") {
      for (const form of root.querySelectorAll("form")) form.reset();
      state = blank();
      show("email", false);
    }
    const input = root.querySelector(`input[name="${field}"][value="${value}"]`);
    if (!input) return;
    input.checked = true;
    const label = input.closest("label")?.textContent.trim();
    note.textContent = `Noted: ${label}. You can change this on the next steps.`;
    note.hidden = false;
  }
  document.addEventListener("click", onPrefill);

  // Keep the step and answers across a hot reload of the hosted demo.
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => {
    for (const form of root.querySelectorAll("form")) read(form);
    return state;
  });
  function start(saved) {
    if (saved?.step && steps[saved.step]) {
      state = { ...blank(), ...saved, values: { ...blank().values, ...saved.values } };
      const v = state.values;
      for (const input of root.querySelectorAll("input, select, textarea")) {
        if (!input.name) continue;
        if (input.type === "checkbox") {
          input.checked = Array.isArray(v[input.name]) ? v[input.name].includes(input.value) : !!v[input.name];
        } else if (typeof v[input.name] === "string") {
          input.value = v[input.name];
        }
      }
      if (state.step === "done") finish();
      else show(state.step, false);
    } else {
      show("email", false);
    }
  }
  if (hot?.ready) hot.ready(start);
  else start(hot?.data);

  return function unmount() {
    root.removeEventListener("submit", onFormSubmit);
    root.removeEventListener("click", onClick);
    document.removeEventListener("click", onPrefill);
  };
}
