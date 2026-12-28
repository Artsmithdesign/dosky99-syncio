import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/jost/400.css";
import "@fontsource/jost/500.css";
import "./bottle.css";
import { mount } from "./mount.js";
import { mountSignup } from "./signup.js";

const root = document.querySelector("[data-mc-motion]");
if (root) {
  mount(root, { showFps: new URLSearchParams(location.search).has("fps") });
}

const signup = document.querySelector("[data-mc-signup]");
if (signup) mountSignup(signup);
