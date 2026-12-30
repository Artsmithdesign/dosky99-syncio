// Hero background: a short candlelit toast. The still (same scene) is
// always there; the video loads only after the page has finished loading
// (so it never competes with the bottle and fonts) and while the hero is near,
// plays slowly and muted, pauses off screen, and fades back to the still
// before each restart so the 5-second clip never visibly jumps. Reduced
// motion and data-saver keep the still.
export function mountSceneVideo(video) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const saveData = navigator.connection?.saveData;
  if (!video || saveData || reduce.matches || !("IntersectionObserver" in window)) return () => {};

  const FADE = 0.9; // seconds before the end to fade back to the still
  let loaded = false;
  let inView = false;
  let pageReady = document.readyState === "complete";

  function load() {
    for (const s of video.querySelectorAll("source[data-src]")) s.src = s.dataset.src;
    video.load();
    loaded = true;
  }
  function play() {
    video.playbackRate = 0.8;
    video.play().catch(() => {});
  }
  const onPlaying = () => video.classList.add("is-playing");
  const onTime = () => {
    if (video.duration && video.duration - video.currentTime < FADE) video.classList.remove("is-playing");
  };
  const onEnded = () => {
    video.currentTime = 0;
    if (inView) play();
  };
  const onReduce = () => {
    if (reduce.matches) {
      video.pause();
      video.classList.remove("is-playing");
    }
  };

  video.addEventListener("playing", onPlaying);
  video.addEventListener("timeupdate", onTime);
  video.addEventListener("ended", onEnded);
  reduce.addEventListener("change", onReduce);

  function update() {
    if (inView && pageReady && !reduce.matches) {
      if (!loaded) load();
      play();
    } else {
      video.pause();
    }
  }
  const onLoad = () => {
    pageReady = true;
    setTimeout(update, 600);
  };
  if (!pageReady) addEventListener("load", onLoad, { once: true });

  const io = new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      update();
    },
    { rootMargin: "200px 0px" },
  );
  io.observe(video.closest("section") || video);

  return function unmount() {
    io.disconnect();
    removeEventListener("load", onLoad);
    video.pause();
    video.removeEventListener("playing", onPlaying);
    video.removeEventListener("timeupdate", onTime);
    video.removeEventListener("ended", onEnded);
    reduce.removeEventListener("change", onReduce);
  };
}
