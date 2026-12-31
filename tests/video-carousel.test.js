const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "video-carousel.js"), "utf8");

function element(children = {}) {
  const listeners = {};
  return {
    ...children,
    listeners,
    classList: { toggle() {} },
    style: { setProperty() {} },
    setAttribute() {},
    addEventListener(type, listener) { listeners[type] = listener; }
  };
}

function fakePlayer() {
  const events = {};
  const player = {
    events,
    playing: false,
    muted: false,
    subscribe(name, listener) { events[name] = listener; },
    play() { this.playing = true; },
    pause() { this.playing = false; },
    mute() { this.muted = true; },
    unmute() { this.muted = false; },
    isMuted() { return this.muted; },
    seek() {}
  };
  return player;
}

function load({ reducedMotion = false } = {}) {
  const slides = ["first", "second"].map((id) => {
    const parts = { ".vc-frame": element(), ".vc-select": element(), ".fb-video": { id } };
    return element({ querySelector: (selector) => parts[selector] });
  });
  const lists = { ".vc-slide": slides, ".vc-tab": [element(), element()], ".vc-caption": [element(), element()] };
  const single = { ".vc-stage": element(), ".vc-sound": element(), ".vc-previous": element(), ".vc-next": element() };
  const carousel = element({
    querySelector: (selector) => single[selector],
    querySelectorAll: (selector) => lists[selector]
  });
  let ready;
  const window = {
    matchMedia: () => ({ matches: reducedMotion }),
    setInterval() {},
    FB: {
      init() {},
      Event: { subscribe(name, listener) { ready = listener; } },
      XFBML: { parse() {} }
    }
  };
  const document = {
    querySelector: (selector) => (selector === ".video-carousel" ? carousel : null),
    addEventListener() {},
    createElement: () => ({}),
    body: { append() {} }
  };
  vm.runInNewContext(source, { window, document });
  window.fbAsyncInit();

  const players = ["first", "second"].map((id) => {
    const player = fakePlayer();
    ready({ type: "video", id, instance: player });
    return player;
  });
  return { players, sound: single[".vc-sound"], next: single[".vc-next"] };
}

test("autoplays muted, advances when a video ends, and carries over sound", () => {
  const { players: [first, second], sound } = load();
  assert.deepEqual([first.playing, first.muted, second.playing], [true, true, false]);

  sound.listeners.click();
  assert.equal(first.muted, false);

  first.events.finishedPlaying();
  assert.deepEqual([first.playing, second.playing, second.muted], [false, true, false]);
});

test("reduced motion waits for the visitor to start playback", () => {
  const { players: [first, second], next, sound } = load({ reducedMotion: true });
  next.listeners.click();
  assert.deepEqual([first.playing, second.playing], [false, false]);

  sound.listeners.click();
  assert.equal(second.playing, true);
});
