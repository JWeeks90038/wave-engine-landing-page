(() => {
  const carousel = document.querySelector(".video-carousel");
  if (!carousel) return;

  const stage = carousel.querySelector(".vc-stage");
  const slides = Array.from(carousel.querySelectorAll(".vc-slide"));
  const tabs = Array.from(carousel.querySelectorAll(".vc-tab"));
  const captions = Array.from(carousel.querySelectorAll(".vc-caption"));
  const soundButton = carousel.querySelector(".vc-sound");
  const videos = slides.map((slide) => slide.querySelector(".vc-video"));
  const autoplay = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let active = 0;
  let wantsPlay = autoplay;
  let soundOn = false;
  let blocked = false;
  let inView = typeof IntersectionObserver !== "function";
  let introDone = !document.querySelector(".site-intro");

  function canPlay() {
    return inView && introDone && !document.hidden;
  }

  function start(video) {
    const result = video.play();
    if (!result) return;
    result.catch((error) => {
      if (error.name !== "NotAllowedError") return;
      if (video.muted) {
        // Some phones (e.g. in low power mode) wait for a first tap.
        blocked = true;
      } else {
        video.muted = true;
        start(video);
      }
    });
  }

  function updateSoundButton() {
    soundButton.hidden = false;
    soundButton.textContent = soundOn ? "Mute" : "Tap for sound";
    soundButton.setAttribute("aria-pressed", String(soundOn));
  }

  function sync() {
    videos.forEach((video, index) => {
      if (index !== active || !canPlay()) {
        video.pause();
      } else if (wantsPlay) {
        video.muted = !soundOn;
        start(video);
      }
    });
    updateSoundButton();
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
    active = next;
    wantsPlay = autoplay;
    render();
    sync();
  }

  videos.forEach((video, index) => {
    video.addEventListener("play", () => {
      if (index === active) wantsPlay = true;
    });
    video.addEventListener("pause", () => {
      // Pauses of the visible, active video come from the visitor.
      if (index === active && canPlay() && video.paused && !video.ended) wantsPlay = false;
    });
    video.addEventListener("volumechange", () => {
      if (index !== active) return;
      soundOn = !video.muted;
      updateSoundButton();
    });
    video.addEventListener("timeupdate", () => {
      if (index === active && video.duration) {
        tabs[index].style.setProperty("--vc-progress", String(video.currentTime / video.duration));
      }
    });
    video.addEventListener("ended", () => {
      if (index !== active) return;
      video.currentTime = 0;
      if (autoplay) show(active + 1);
    });
  });

  tabs.forEach((tab, index) => tab.addEventListener("click", () => show(index)));
  slides.forEach((slide, index) => slide.querySelector(".vc-select").addEventListener("click", () => show(index)));
  carousel.querySelector(".vc-previous").addEventListener("click", () => show(active - 1));
  carousel.querySelector(".vc-next").addEventListener("click", () => show(active + 1));
  carousel.addEventListener("keydown", (event) => {
    if (videos.includes(event.target)) return;
    if (event.key === "ArrowLeft") show(active - 1);
    if (event.key === "ArrowRight") show(active + 1);
  });
  soundButton.addEventListener("click", () => {
    soundOn = !soundOn;
    wantsPlay = true;
    sync();
  });

  let swipeStart = null;
  stage.addEventListener("pointerdown", (event) => {
    // Leave drags on the video's own seek bar alone.
    const onControls = videos.includes(event.target) && event.target.getBoundingClientRect().bottom - event.clientY < 70;
    swipeStart = onControls ? null : event.clientX;
  });
  stage.addEventListener("pointerup", (event) => {
    const distance = swipeStart === null ? 0 : event.clientX - swipeStart;
    swipeStart = null;
    if (Math.abs(distance) > 50) show(active + (distance < 0 ? 1 : -1));
  });

  function retry() {
    if (!blocked) return;
    blocked = false;
    sync();
  }
  document.addEventListener("click", retry);
  document.addEventListener("touchend", retry);
  document.addEventListener("visibilitychange", sync);
  document.addEventListener("wave-intro-done", () => {
    introDone = true;
    sync();
  });
  if (typeof IntersectionObserver === "function") {
    new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.5;
      sync();
    }, { threshold: 0.5 }).observe(stage);
  }

  render();
  sync();
})();
