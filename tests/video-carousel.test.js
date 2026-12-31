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

function fakeVideo(blockedPlays) {
  return element({
    paused: true,
    muted: true,
    play() {
      if (blockedPlays.count > 0) {
        blockedPlays.count -= 1;
        return Promise.reject(Object.assign(new Error("blocked"), { name: "NotAllowedError" }));
      }
      this.paused = false;
      return Promise.resolve();
    },
    pause() { this.paused = true; }
  });
}

function load({ reducedMotion = false, blocked = 0, intro = false } = {}) {
  const blockedPlays = { count: blocked };
  const videos = [fakeVideo(blockedPlays), fakeVideo(blockedPlays)];
  const slides = videos.map((video) => {
    const parts = { ".vc-frame": element(), ".vc-select": element(), ".vc-video": video };
    return element({ querySelector: (selector) => parts[selector] });
  });
  const lists = { ".vc-slide": slides, ".vc-tab": [element(), element()], ".vc-caption": [element(), element()] };
  const single = { ".vc-stage": element(), ".vc-sound": element(), ".vc-previous": element(), ".vc-next": element() };
  const carousel = element({
    querySelector: (selector) => single[selector],
    querySelectorAll: (selector) => lists[selector]
  });
  const document = element({
    querySelector: (selector) => {
      if (selector === ".video-carousel") return carousel;
      return selector === ".site-intro" && intro ? element() : null;
    }
  });
  vm.runInNewContext(source, { window: { matchMedia: () => ({ matches: reducedMotion }) }, document });

  return { videos, document, sound: single[".vc-sound"], next: single[".vc-next"] };
}

test("autoplays muted, advances when a video ends, and carries over sound", () => {
  const { videos: [first, second], sound } = load();
  assert.deepEqual([first.paused, first.muted, second.paused], [false, true, true]);

  sound.listeners.click();
  assert.equal(first.muted, false);

  first.listeners.ended();
  assert.deepEqual([first.paused, second.paused, second.muted], [true, false, false]);
});

test("reduced motion waits for the visitor to start playback", () => {
  const { videos: [first, second], next, sound } = load({ reducedMotion: true });
  next.listeners.click();
  assert.deepEqual([first.paused, second.paused], [true, true]);

  sound.listeners.click();
  assert.equal(second.paused, false);
});

test("waits for the intro screen to finish, then autoplays", () => {
  const { videos: [first], document } = load({ intro: true });
  assert.equal(first.paused, true);

  document.listeners["wave-intro-done"]();
  assert.equal(first.paused, false);
});

test("starts on the first tap when the device blocks autoplay", async () => {
  const { videos: [first], document } = load({ blocked: 1 });
  await new Promise(setImmediate);
  assert.equal(first.paused, true);

  document.listeners.touchend();
  assert.equal(first.paused, false);
});
