// Buttons further down the page ("Become a founding member", "Wait for the
// Merlot", "Save a seat") open the sign-up in a popup instead of scrolling
// to it. The same form moves into the dialog and back again on close, so
// prefilled ticks and progress carry over. Without <dialog> support the
// links still jump to #first-pour.
export function mountSignupPopup(flow) {
  const dialog = document.querySelector("[data-mc-popup]");
  if (!dialog?.showModal) return () => {};
  const slot = dialog.querySelector("[data-mc-popup-body]");
  const title = dialog.querySelector("[data-mc-popup-title]");
  const home = flow.parentElement;
  const holder = document.createElement("div");
  holder.className = "mc-flow-holder";
  let opener = null;

  function open(link) {
    opener = link;
    title.textContent = link.textContent.trim();
    // Keep the section's height while the form is away, so nothing shifts.
    holder.style.height = `${flow.offsetHeight}px`;
    home.replaceChild(holder, flow);
    slot.append(flow);
    document.documentElement.style.overflow = "hidden";
    dialog.showModal();
    const field = flow.querySelector('[data-step]:not([hidden]) input:not([type="checkbox"])');
    (field || flow.querySelector("[data-step]:not([hidden]) h3"))?.focus();
  }

  function onClick(e) {
    const link = e.target.closest("[data-mc-prefill]");
    if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    open(link);
  }

  function onClose() {
    home.replaceChild(flow, holder);
    document.documentElement.style.overflow = "";
    opener?.focus({ preventScroll: true });
    opener = null;
  }

  function onDialogClick(e) {
    // Click on the backdrop (outside the panel) or the close button.
    if (e.target === dialog || e.target.closest("[data-mc-popup-close]")) dialog.close();
  }

  document.addEventListener("click", onClick);
  dialog.addEventListener("close", onClose);
  dialog.addEventListener("click", onDialogClick);

  return function unmount() {
    if (dialog.open) dialog.close();
    document.removeEventListener("click", onClick);
    dialog.removeEventListener("close", onClose);
    dialog.removeEventListener("click", onDialogClick);
  };
}
