// mc-motion: one self-contained bundle. WordPress renders the markup,
// mount(el) enhances it. All wine text stays in the DOM.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { makeLabels } from "./label.js";
import { playIntro } from "./intro.js";
import { ageGate } from "./gate.js";

gsap.registerPlugin(ScrollTrigger);

const TAU = Math.PI * 2;
const FULL = "circle(150% at 50% 100%)";
const NONE = "circle(0% at 50% 100%)";
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mixNum = (a, b, t) => a + (b - a) * t;

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function mount(el, options = {}) {
  const heroAnchor = el.querySelector('[data-mc-anchor="hero"]');
  const collAnchor = el.querySelector('[data-mc-anchor="collection"]');
  const collection = el.querySelector("[data-mc-collection]");
  const picks = [...el.querySelectorAll("[data-mc-pick]")];
  const wines = [...el.querySelectorAll("[data-mc-wine]")];
  const wipes = [...el.querySelectorAll("[data-mc-wipe]")];
  const fallback = el.querySelector("[data-mc-fallback]");
  const heroFallback = heroAnchor.querySelector(".mc-fallback");
  let labelUrls = null; // data: URLs of the drawn labels, for the no-WebGL view
  const varietals = picks.map((b) => ({ ...b.dataset }));
  // Third stop: the Mansfield Cellars arch, with its own label and glass.
  const mansAnchor = el.querySelector('[data-mc-anchor="mansfield"]');
  const mansWine = mansAnchor ? { ...mansAnchor.dataset } : null;
  const allWines = mansWine ? [...varietals, mansWine] : varietals;
  let mansGlinted = false;
  const heroKey = heroAnchor.dataset.key;
  const last = varietals.length - 1;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = { rise: reduce ? 0 : 1, travel: 0, spin: 0, glint: 0 };
  let glinted = 0; // wine whose label last glinted
  let active = 0;
  let tl = null;
  let scene3d = null;
  let disposed = false;
  let lastSig = "";
  let lastStill = "";

  function setActive(i) {
    if (i === active) return;
    active = i;
    picks.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
    if (labelUrls) fallback.src = labelUrls[varietals[i].key];
  }

  // Instant state, used by reduced motion.
  function show(i) {
    state.spin = i;
    wipes.forEach((w, j) => gsap.set(w, { clipPath: j <= i ? FULL : NONE }));
    wines.forEach((w, j) => gsap.set(w, { opacity: j === i ? 1 : 0, y: 0 }));
    setActive(i);
  }

  const mm = gsap.matchMedia();
  mm.add(
    { motion: "(prefers-reduced-motion: no-preference)", still: "(prefers-reduced-motion: reduce)" },
    (ctx) => {
      if (ctx.conditions.still) {
        show(active);
        // No scroll-linked movement: the bottle changes place, it does not travel.
        ScrollTrigger.create({
          trigger: collection,
          start: "top center",
          end: "max",
          onToggle: (s) => (state.travel = s.isActive ? 1 : 0),
        });
        return;
      }

      gsap.set(wipes, { clipPath: (j) => (j === 0 ? FULL : NONE) });
      gsap.set(wines, { opacity: (j) => (j === 0 ? 1 : 0), y: (j) => (j === 0 ? 0 : 12) });

      // Line-art props drift a little slower than the page.
      el.querySelectorAll("[data-mc-drift]").forEach((prop) => {
        gsap.to(prop, {
          y: Number(prop.dataset.mcDrift),
          ease: "none",
          scrollTrigger: { trigger: prop.parentElement, start: "top bottom", end: "bottom top", scrub: true },
        });
      });

      // Step 1b: the bottle travels from the hero arch into the collection
      // arch, turning once; the label is swapped while it faces away.
      ScrollTrigger.create({
        trigger: collection,
        start: "top bottom",
        end: "top top",
        scrub: true,
        onUpdate: (s) => (state.travel = s.progress),
      });

      // Step 2: one turn per varietal, accent wipe across the arch.
      tl = gsap.timeline({
        // The scrubbed timeline keeps rendering after scrolling stops,
        // so the active wine is read here, not in the trigger's onUpdate.
        onUpdate: () => {
          const i = Math.round(state.spin);
          setActive(i);
          // Glint once the new label has turned to face the viewer.
          if (i !== glinted && Math.abs(state.spin - i) < 0.03) {
            glinted = i;
            gsap.fromTo(state, { glint: 0.001 }, { glint: 1, duration: 0.9, ease: "power1.inOut" });
          }
        },
        scrollTrigger: {
          trigger: collection,
          pin: true,
          start: "top top",
          end: () => "+=" + window.innerHeight * last,
          scrub: 0.6,
          // inertia: false snaps to the nearest wine, never flings past several.
          snap: { snapTo: "labels", inertia: false, duration: { min: 0.2, max: 0.8 }, ease: "power2.inOut" },
          invalidateOnRefresh: true,
        },
      });
      tl.addLabel("v0", 0);
      for (let i = 1; i <= last; i++) {
        const at = i - 1;
        tl.to(state, { spin: i, duration: 1, ease: "power1.inOut" }, at)
          .to(wipes[i], { clipPath: FULL, duration: 0.7, ease: "power2.inOut" }, at + 0.15)
          .to(wines[i - 1], { opacity: 0, y: -12, duration: 0.3, ease: "power1.in" }, at + 0.2)
          .to(wines[i], { opacity: 1, y: 0, duration: 0.3, ease: "power1.out" }, at + 0.5)
          .addLabel("v" + i, i);
      }
      return () => {
        tl = null;
      };
    },
  );

  function onPick(e) {
    const b = e.target.closest("[data-mc-pick]");
    if (!b) return;
    const i = picks.indexOf(b);
    if (tl) {
      window.scrollTo({ top: tl.scrollTrigger.labelToScroll("v" + i), behavior: "smooth" });
    } else {
      show(i);
    }
  }
  el.addEventListener("click", onPick);


  // Idle life: a slow sway of about 6 degrees, and every 8 s the key light
  // sweeps across the glass and back. Off with reduced motion. Renders
  // stop on their own when the bottle is off screen or the tab is hidden.
  function idle() {
    if (reduce) return { sway: 0, light: -2 };
    const time = gsap.ticker.time;
    const sway = Math.sin((time * TAU) / 7) * 0.1;
    const p = (time % 8) / 8;
    const light = p < 0.35 ? -2 + 6 * Math.sin((Math.PI * p) / 0.35) ** 2 : -2;
    return { sway, light };
  }

  // Bottle pose from the two anchors and the scroll state.
  function pose() {
    const fit = (r) => ({ x: r.left + r.width / 2, bottom: r.bottom - r.height * 0.06, h: r.height * 0.84 });
    const A = fit(heroAnchor.getBoundingClientRect());
    const B = fit(collAnchor.getBoundingClientRect());
    const t = state.travel;
    const k = smooth(0, 1, t);
    const h = mixNum(A.h, B.h, k);
    const x = mixNum(A.x, B.x, k);
    const y = mixNum(A.bottom, B.bottom, k) - h / 2 + state.rise * h * 0.18;
    const { sway, light } = idle();
    const glint = state.glint;

    // Mansfield: once the collection has gone, the bottle turns half a
    // revolution into the Mansfield arch as it scrolls up into view.
    if (mansAnchor) {
      const mr = mansAnchor.getBoundingClientRect();
      if (mr.top < window.innerHeight && collAnchor.getBoundingClientRect().bottom < 0) {
        const M = fit(mr);
        const q = smooth(0, 1, (window.innerHeight - mr.top) / (window.innerHeight * 0.75));
        if (q > 0.995 && !mansGlinted && !reduce) {
          mansGlinted = true;
          gsap.fromTo(state, { glint: 0.001 }, { glint: 1, duration: 0.9, ease: "power1.inOut" });
        }
        return {
          x: M.x, y: M.bottom - M.h / 2, h: M.h, light, glint,
          rotation: (reduce ? 0 : -(1 - q) * Math.PI) + sway,
          from: mansWine.key, to: mansWine.key, mix: 0,
        };
      }
    }
    if (t < 1) {
      return {
        x, y, h, light, glint,
        rotation: t * TAU + sway,
        from: heroKey, to: varietals[0].key, mix: smooth(0.35, 0.65, t),
      };
    }
    const s = state.spin;
    const i = Math.min(Math.floor(s), last);
    const j = Math.min(i + 1, last);
    return {
      x, y, h, light, glint,
      rotation: TAU + s * TAU + sway,
      from: varietals[i].key,
      to: varietals[j].key,
      mix: smooth(0.35, 0.65, s - i),
    };
  }

  const canvas = document.createElement("canvas");
  canvas.className = "mc-canvas";
  canvas.setAttribute("aria-hidden", "true");

  // Frame-rate readout: ?fps, or three taps on the concept tag (for phones,
  // where the demo's address can't be edited).
  let hud = null;
  function showHud() {
    if (hud) return;
    hud = document.createElement("div");
    hud.className = "mc-hud";
    el.appendChild(hud);
    window.__mcState = state;
  }
  el.addEventListener("mc-fps", showHud);
  if (options.showFps) showHud();
  let frames = 0;
  let renders = 0;
  let since = performance.now();

  function tick() {
    frames++;
    const p = pose();
    const visible = p.y + p.h / 2 > 0 && p.y - p.h / 2 < window.innerHeight;
    canvas.style.visibility = visible ? "visible" : "hidden";
    canvas.style.opacity = String(1 - state.rise);
    if (visible) watch(); // times every frame while the bottle is on screen
    const sig = visible
      ? [p.x.toFixed(1), p.y.toFixed(1), p.h.toFixed(1), p.rotation.toFixed(4), p.from, p.to,
         p.mix.toFixed(3), p.light.toFixed(2), p.glint.toFixed(3)].join()
      : "off";
    // On phones, frames where only the idle sway moved are drawn at half
    // rate (about 30 a second): the sway is slow, the battery matters.
    const still = [p.x.toFixed(1), p.y.toFixed(1), p.h.toFixed(1), state.travel, state.spin, state.rise, state.glint].join();
    const idleOnly = still === lastStill;
    lastStill = still;
    if (coarse && idleOnly && frames % 2) return;
    if (visible && sig !== lastSig) {
      scene3d.render(p);
      renders++;
    }
    lastSig = sig;
    if (hud) {
      const now = performance.now();
      if (now - since >= 1000) {
        hud.textContent = `${Math.round((frames * 1000) / (now - since))} fps, ${renders} renders/s, ${pixelRatio}x`;
        frames = renders = 0;
        since = now;
      }
    }
  }

  // Resolution: phones start at 1.5x (sharp, a third fewer pixels than 2x).
  // If frames still run slow (median over 22 ms, under ~45 fps), step down.
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2);
  let lastFrame = 0;
  let samples = [];
  function watch() {
    const now = performance.now();
    const dt = now - lastFrame;
    lastFrame = now;
    if (dt > 100) return; // a pause, not a slow frame
    samples.push(dt);
    if (samples.length < 90) return;
    samples.sort((a, b) => a - b);
    const median = samples[45];
    samples = [];
    if (median > 22 && pixelRatio > 1) {
      pixelRatio = Math.max(1, pixelRatio - 0.25);
      scene3d.setPixelRatio(pixelRatio);
      lastSig = "";
    }
  }

  const ro = new ResizeObserver(() => {
    scene3d?.resize(canvas.clientWidth, canvas.clientHeight);
    lastSig = "";
  });

  const labelsReady = makeLabels(allWines, el.dataset.mcCrest);

  // No WebGL: show the drawn labels flat in the arches instead.
  async function fail(err) {
    if (err) console.error(err);
    canvas.remove();
    el.classList.add("mc-no-webgl");
    const labels = await labelsReady;
    labelUrls = Object.fromEntries(Object.entries(labels).map(([k, c]) => [k, c.toDataURL("image/png")]));
    heroFallback.src = labelUrls[heroKey];
    if (mansWine) mansAnchor.querySelector(".mc-fallback").src = labelUrls[mansWine.key];
    fallback.src = labelUrls[varietals[active].key];
  }

  async function load() {
    try {
      const [{ createBottleScene }, labels] = [await import("./scene.js"), await labelsReady];
      const s = await createBottleScene(canvas, allWines, labels, { pixelRatio });
      if (disposed) return s.dispose();
      scene3d = s;
      scene3d.resize(canvas.clientWidth, canvas.clientHeight);
      ro.observe(canvas);
      gsap.ticker.add(tick);
      await gateReady;
      if (state.rise > 0 && !disposed) {
        // The bottle rises into the arch, never before the outline has begun.
        const wait = Math.max(0, 0.45 - (performance.now() - started) / 1000);
        gsap.to(state, { rise: 0, duration: 1.8, ease: "expo.out", delay: wait });
      }
    } catch (err) {
      fail(err);
    }
  }

  // The 21+ check comes first on a first visit; the opening follows it.
  let started = performance.now();
  let stopIntro = () => {};
  const gateReady = ageGate(el.querySelector("[data-mc-gate]")).then(() => {
    started = performance.now();
    if (!disposed) stopIntro = playIntro(el.querySelector(".mc-hero"));
  });

  if (webglAvailable()) {
    el.appendChild(canvas);
    // Load three.js after first paint so it never blocks the headline.
    requestAnimationFrame(() => setTimeout(load, 0));
  } else {
    fail();
  }

  return function unmount() {
    disposed = true;
    stopIntro();
    mm.revert();
    gsap.ticker.remove(tick);
    ro.disconnect();
    el.removeEventListener("click", onPick);
    el.removeEventListener("mc-fps", showHud);
    scene3d?.dispose();
    canvas.remove();
    hud?.remove();
  };
}
