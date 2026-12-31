(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // The home page replays the intro on every load; other pages show it once per tab.
  const everyVisit = document.documentElement.dataset.intro === "every-visit";

  try {
    if (!everyVisit && window.sessionStorage.getItem("wave-engine-intro-seen")) return;
    window.sessionStorage.setItem("wave-engine-intro-seen", "true");
  } catch (error) {
    console.warn("Unable to save intro preference:", error);
  }

  const intro = document.createElement("div");
  intro.className = "site-intro";
  intro.setAttribute("aria-hidden", "true");
  intro.innerHTML = `
    <div class="site-intro-content">
      <p class="site-intro-eyebrow">Independent sound. Unfiltered power.</p>
      <div class="site-intro-mark"><span>WAVE</span> <span>ENGINE</span></div>
      <div class="site-intro-wave" aria-hidden="true">
        <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
        <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
        <i></i><i></i><i></i>
      </div>
      <p class="site-intro-tagline">Cinematic stories. Original soundtracks.</p>
      <div class="site-intro-progress"><span></span></div>
    </div>
  `;
  // This script runs in <head> so the intro covers the page from its first frame.
  document.documentElement.append(intro);

  // Start the 3 seconds only once the screen is drawing smoothly. Browsers render
  // no frames while preloading or in a background tab, and often stall while first
  // drawing the page, which would otherwise eat into the visible intro.
  let firstFrame;
  let previousFrame;
  let smoothFrames = 0;
  const waitForScreen = (now) => {
    if (firstFrame === undefined) firstFrame = now;
    smoothFrames = now - previousFrame < 100 ? smoothFrames + 1 : 0;
    previousFrame = now;
    if (smoothFrames < 10 && now - firstFrame < 4000) {
      window.requestAnimationFrame(waitForScreen);
      return;
    }
    intro.classList.add("is-playing");
    window.setTimeout(() => {
      intro.remove();
      document.dispatchEvent(new Event("wave-intro-done"));
    }, 3000);
  };
  window.requestAnimationFrame(waitForScreen);
})();
