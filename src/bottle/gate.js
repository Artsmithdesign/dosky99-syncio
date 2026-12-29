// 21+ check on the first visit. The inline script in <head> adds .mc-gate
// when no earlier "yes" is stored; this opens the dialog and resolves once
// the visitor confirms. The opening and the bottle's rise wait for it.
export function ageGate(dialog) {
  const root = document.documentElement;
  if (!dialog || !root.classList.contains("mc-gate")) return Promise.resolve();

  const yes = dialog.querySelector("[data-mc-gate-yes]");
  const no = dialog.querySelector("[data-mc-gate-no]");
  const line = dialog.querySelector("[data-mc-gate-line]");

  return new Promise((resolve) => {
    root.style.overflow = "hidden";
    dialog.addEventListener("cancel", (e) => e.preventDefault()); // Esc does not skip it
    dialog.showModal();
    yes.addEventListener("click", () => {
      try {
        localStorage.setItem("mc-age-ok", "1");
      } catch {
        /* private mode: asked again next visit */
      }
      dialog.close();
      root.style.overflow = "";
      root.classList.remove("mc-gate");
      resolve();
    });
    no.addEventListener("click", () => {
      line.textContent = "Please come back when you are 21. We will be glad to see you then.";
      no.hidden = true;
      yes.textContent = "I am 21 or older";
    });
  });
}
