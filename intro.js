(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  try {
    if (window.sessionStorage.getItem("wave-engine-intro-seen")) return;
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
  document.body.append(intro);
  window.setTimeout(() => {
    intro.remove();
    document.dispatchEvent(new Event("wave-intro-done"));
  }, 3000);
})();
