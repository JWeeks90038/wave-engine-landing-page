(() => {
  const carousel = document.querySelector(".video-carousel");
  if (!carousel) return;

  const stage = carousel.querySelector(".vc-stage");
  const slides = Array.from(carousel.querySelectorAll(".vc-slide"));
  const tabs = Array.from(carousel.querySelectorAll(".vc-tab"));
  const captions = Array.from(carousel.querySelectorAll(".vc-caption"));
  const soundButton = carousel.querySelector(".vc-sound");
  const players = [];
  const autoplay = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const intro = document.querySelector(".site-intro");

  let active = 0;
  let wantsPlay = autoplay;
  let soundOn = false;
  let inView = typeof IntersectionObserver !== "function";
  let introDone = !intro;

  function canPlay() {
    return inView && introDone && !document.hidden;
  }

  function sync() {
    players.forEach((player, index) => {
      if (index !== active || !canPlay()) {
        player.pause();
      } else if (wantsPlay) {
        if (soundOn) player.unmute();
        else player.mute();
        player.play();
      }
    });
    soundButton.hidden = !players[active];
    soundButton.textContent = soundOn ? "Mute" : "Tap for sound";
    soundButton.setAttribute("aria-pressed", String(soundOn));
  }

  function render() {
    slides.forEach((slide, index) => {
      const offset = index - active;
      slide.classList.toggle("is-active", offset === 0);
      slide.classList.toggle("is-previous", offset === -1);
      slide.classList.toggle("is-next", offset === 1);
      slide.querySelector(".vc-frame").inert = offset !== 0;
      slide.querySelector(".vc-select").hidden = offset === 0;
    });
    tabs.forEach((tab, index) => {
      tab.setAttribute("aria-current", String(index === active));
      tab.style.setProperty("--vc-progress", "0");
    });
    captions.forEach((caption, index) => caption.classList.toggle("is-active", index === active));
  }

  function show(index) {
    const next = (index + slides.length) % slides.length;
    if (next === active) return;
    // Keep a choice made with Facebook's own volume control.
    if (players[active] && wantsPlay && canPlay()) soundOn = !players[active].isMuted();
    active = next;
    wantsPlay = autoplay;
    render();
    sync();
  }

  // Facebook may draw a narrower player than requested, so scale from its real width.
  function fit(slide) {
    const frame = slide.querySelector(".vc-frame");
    const iframe = slide.querySelector("iframe");
    if (!iframe || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(() => {
      if (iframe.offsetWidth) frame.style.setProperty("--vc-scale", String(frame.clientWidth / iframe.offsetWidth));
    });
    observer.observe(frame);
    observer.observe(iframe);
  }

  function register(index, player) {
    players[index] = player;
    fit(slides[index]);
    player.subscribe("startedPlaying", () => {
      if (index === active) wantsPlay = true;
    });
    player.subscribe("paused", () => {
      // Pauses of the visible, active video come from the visitor.
      if (index === active && canPlay()) wantsPlay = false;
    });
    player.subscribe("finishedPlaying", () => {
      if (index !== active) return;
      player.seek(0);
      if (autoplay) show(active + 1);
    });
    sync();
  }

  tabs.forEach((tab, index) => tab.addEventListener("click", () => show(index)));
  slides.forEach((slide, index) => slide.querySelector(".vc-select").addEventListener("click", () => show(index)));
  carousel.querySelector(".vc-previous").addEventListener("click", () => show(active - 1));
  carousel.querySelector(".vc-next").addEventListener("click", () => show(active + 1));
  carousel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") show(active - 1);
    if (event.key === "ArrowRight") show(active + 1);
  });
  soundButton.addEventListener("click", () => {
    soundOn = !soundOn;
    wantsPlay = true;
    sync();
  });

  let swipeStart = null;
  stage.addEventListener("pointerdown", (event) => { swipeStart = event.clientX; });
  stage.addEventListener("pointerup", (event) => {
    const distance = swipeStart === null ? 0 : event.clientX - swipeStart;
    swipeStart = null;
    if (Math.abs(distance) > 50) show(active + (distance < 0 ? 1 : -1));
  });

  document.addEventListener("visibilitychange", sync);
  if (!introDone) {
    intro.addEventListener("animationend", (event) => {
      if (event.target !== intro) return;
      introDone = true;
      sync();
    });
  }
  if (typeof IntersectionObserver === "function") {
    new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.5;
      sync();
    }, { threshold: 0.5 }).observe(stage);
  }
  window.setInterval(() => {
    const player = players[active];
    const duration = player && player.getDuration();
    if (duration) tabs[active].style.setProperty("--vc-progress", String(player.getCurrentPosition() / duration));
  }, 250);

  render();

  window.fbAsyncInit = () => {
    window.FB.init({ xfbml: false, version: "v24.0" });
    window.FB.Event.subscribe("xfbml.ready", (message) => {
      const index = slides.findIndex((slide) => slide.querySelector(".fb-video").id === message.id);
      if (message.type === "video" && index !== -1) register(index, message.instance);
    });
    window.FB.XFBML.parse(carousel);
  };
  const sdk = document.createElement("script");
  sdk.src = "https://connect.facebook.net/en_US/sdk.js";
  sdk.async = true;
  document.body.append(sdk);
})();
