import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/jost/400.css";
import "@fontsource/jost/500.css";
import "@fontsource/cinzel/latin-500.css";
import "@fontsource/cinzel/latin-700.css";
import "@fontsource/im-fell-english/latin-400-italic.css";
import "./bottle.css";
import { mount } from "./mount.js";
import { mountSignup } from "./signup.js";
import { mountSections } from "./sections.js";
import { pushToInbox } from "../crm/inbox.js";
import { mountSignupPopup } from "./popup.js";
import { mountSceneVideo } from "./scene-video.js";

const root = document.querySelector("[data-mc-motion]");
if (root) {
  mount(root, { showFps: new URLSearchParams(location.search).has("fps") });
  mountSections(root);
  mountSceneVideo(root.querySelector("[data-mc-scene-video]"));

  // Three quick taps on the concept tag show the frame-rate readout.
  let taps = [];
  root.querySelector(".mc-concept")?.addEventListener("click", () => {
    const now = Date.now();
    taps = [...taps.filter((t) => now - t < 1200), now];
    if (taps.length >= 3) root.dispatchEvent(new Event("mc-fps"));
  });
}

const signup = document.querySelector("[data-mc-signup]");
// Each sign-up also lands in the demo owner portal (portal.html).
if (signup) {
  mountSignup(signup, { onSubmit: pushToInbox });
  mountSignupPopup(signup);
}
