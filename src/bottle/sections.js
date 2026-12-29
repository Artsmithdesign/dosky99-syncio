// Page-wide motion outside the bottle: the header, the phone menu, text
// reveals, the Mansfield smoke and the ten-day journey line.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

function header(el) {
  const head = el.querySelector("[data-mc-header]");
  const toggle = head.querySelector("[data-mc-menu-toggle]");
  const menu = head.querySelector("[data-mc-menu]");
  const label = toggle.querySelector(".mc-nav__toggle-label");

  // A solid band once the page has moved, so links stay readable.
  const onScroll = () => head.classList.toggle("is-scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const set = (open) => {
    head.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    label.textContent = open ? "Close" : "Menu";
    document.documentElement.style.overflow = open ? "hidden" : "";
  };
  const onToggle = () => set(toggle.getAttribute("aria-expanded") !== "true");
  const onMenu = (e) => e.target.closest("a") && set(false);
  const onKey = (e) => {
    if (e.key === "Escape" && head.classList.contains("is-open")) {
      set(false);
      toggle.focus();
    }
  };
  toggle.addEventListener("click", onToggle);
  menu.addEventListener("click", onMenu);
  document.addEventListener("keydown", onKey);
  return () => {
    window.removeEventListener("scroll", onScroll);
    toggle.removeEventListener("click", onToggle);
    menu.removeEventListener("click", onMenu);
    document.removeEventListener("keydown", onKey);
  };
}

export function mountSections(el) {
  const offHeader = header(el);
  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {
    // Text rises in as it arrives, in reading order, once.
    const items = gsap.utils.toArray(el.querySelectorAll("[data-mc-reveal]:not([data-mc-reveal=art])"));
    gsap.set(items, { opacity: 0, y: 28 });
    ScrollTrigger.batch(items, {
      start: "top 88%",
      once: true,
      onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, ease: "expo.out", stagger: 0.09 }),
    });

    // Illustrations unveil from the bottom, like a print being lifted.
    el.querySelectorAll("[data-mc-reveal=art]").forEach((art) => {
      gsap.fromTo(
        art,
        { clipPath: "inset(100% 0% 0% 0%)" },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          duration: 1.4,
          ease: "power3.inOut",
          scrollTrigger: { trigger: art, start: "top 80%", once: true },
        },
      );
    });

    // Mansfield smoke draws itself upward while the section scrolls in.
    const smoke = el.querySelector("[data-mc-smoke]");
    if (smoke) {
      const paths = [...smoke.querySelectorAll("path")];
      paths.forEach((p) => {
        const len = p.getTotalLength();
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });
      gsap.to(paths, {
        strokeDashoffset: 0,
        ease: "none",
        stagger: 0.15,
        scrollTrigger: { trigger: smoke.closest("section"), start: "top 70%", end: "center 45%", scrub: 0.8 },
      });
    }

    // Journey: a gold line runs across ten days, each day lighting as the
    // line reaches it.
    const journeys = el.querySelector("[data-mc-journeys]");
    if (journeys) {
      const line = journeys.querySelector("[data-mc-route-line]");
      const days = [...journeys.querySelectorAll("[data-mc-route-day]")];
      const tl = gsap.timeline({
        scrollTrigger: { trigger: journeys, start: "top 70%", end: "center 50%", scrub: 0.6 },
      });
      tl.fromTo(line, { scaleX: 0 }, { scaleX: 1, ease: "none", duration: 1 }, 0);
      days.forEach((d, i) => {
        tl.fromTo(d, { scale: 0.4, opacity: 0.3 }, { scale: 1, opacity: 1, duration: 0.06, ease: "back.out(3)" }, (i / (days.length - 1)) * 0.94);
      });
    }
  });

  return () => {
    offHeader();
    mm.revert();
  };
}
