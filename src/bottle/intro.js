// Hero opening, once per visit: the arch's gold outline draws itself, the
// room comes up like candles being lit, the headline rises, the button
// arrives last (all in by ~1.4 s). Any scroll, key or tap finishes it.
// The inline script in <head> adds .mc-intro only when motion is allowed
// and the intro has not played this session; CSS hides the parts until then.
import { gsap } from "gsap";

const SVG = "http://www.w3.org/2000/svg";

// Permanent hairline outline of the hero arch, sized in real pixels so the
// semicircle stays round and the stroke stays 1 px.
function archLine(arch) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "mc-arch__line");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG, "path");
  svg.appendChild(path);
  arch.appendChild(svg);
  arch.classList.add("mc-lined");

  const fit = () => {
    const w = arch.clientWidth;
    const h = arch.clientHeight;
    const r = w / 2 - 0.5;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    // Bottom left, up, over the top, down to bottom right.
    path.setAttribute("d", `M0.5 ${h} V${r + 0.5} A${r} ${r} 0 0 1 ${w - 0.5} ${r + 0.5} V${h}`);
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(arch);
  return { path, stop: () => ro.disconnect() };
}

export function playIntro(hero) {
  const arch = hero.querySelector(".mc-arch--hero");
  const line = archLine(arch);
  const root = document.documentElement;
  if (!root.classList.contains("mc-intro")) return line.stop;

  try {
    sessionStorage.setItem("mc-intro-seen", "1");
  } catch {
    /* private mode: the intro may play again, which is fine */
  }

  const words = hero.querySelectorAll(".mc-hero__word");
  const rest = hero.querySelectorAll("[data-mc-intro]");
  const len = line.path.getTotalLength();

  const tl = gsap.timeline({
    defaults: { overwrite: "auto" },
    onComplete: finish,
  });
  tl.fromTo(line.path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, 0)
    // Candlelight: the room brightens unevenly, with two small dips.
    .fromTo(
      arch,
      { "--dim": 1 },
      { keyframes: { "--dim": [1, 0.7, 0.82, 0.45, 0.55, 0.2, 0], easeEach: "sine.inOut" }, duration: 1.3, ease: "none" },
      0.25,
    )
    .fromTo(words, { opacity: 0, yPercent: 45 }, { opacity: 1, yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.12 }, 0.35)
    .fromTo(rest, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out", stagger: 0.1 }, 0.75);

  function finish() {
    root.classList.remove("mc-intro");
    gsap.set([words, rest], { clearProps: "opacity,transform" });
    gsap.set(arch, { clearProps: "--dim" });
    gsap.set(line.path, { clearProps: "strokeDasharray,strokeDashoffset" });
    off();
  }

  const skip = () => tl.progress(1);
  const events = ["wheel", "touchstart", "keydown", "pointerdown", "scroll"];
  const off = () => events.forEach((e) => window.removeEventListener(e, skip));
  events.forEach((e) => window.addEventListener(e, skip, { passive: true, once: true }));

  return () => {
    tl.kill();
    off();
    line.stop();
  };
}
