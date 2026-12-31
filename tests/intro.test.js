const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const source = fs.readFileSync(path.join(root, "intro.js"), "utf8");

function visit({ storage = new Map(), reducedMotion = false, storageBlocked = false, home = false } = {}) {
  const elements = [];
  const timers = [];
  const frames = [];
  const warnings = [];
  const document = {
    documentElement: {
      dataset: home ? { intro: "every-visit" } : {},
      append(element) { elements.push(element); }
    },
    dispatchEvent() {},
    createElement() {
      return {
        classList: { add() {} },
        setAttribute(name, value) { this[name] = value; },
        remove() { this.removed = true; }
      };
    }
  };
  const window = {
    matchMedia: () => ({ matches: reducedMotion }),
    sessionStorage: {
      getItem(key) {
        if (storageBlocked) throw new Error("Storage blocked");
        return storage.get(key);
      },
      setItem(key, value) { storage.set(key, value); }
    },
    setTimeout(callback, delay) { timers.push({ callback, delay }); },
    requestAnimationFrame(callback) { frames.push(callback); }
  };
  vm.runInNewContext(source, {
    document, window, Event, console: { warn: (...args) => warnings.push(args) }
  });
  let now = 0;
  const paint = (interval = 16, limit = Infinity) => {
    for (let i = 0; i < limit && frames.length; i += 1) frames.shift()(now += interval);
  };
  return { elements, timers, warnings, paint };
}

test("intro appears once per tab and is removed after three seconds", () => {
  const storage = new Map();
  const first = visit({ storage });
  assert.equal(first.elements.length, 1);
  assert.equal(first.elements[0].className, "site-intro");
  assert.equal(first.elements[0]["aria-hidden"], "true");
  assert.equal(first.timers.length, 0, "countdown waits until the intro is on screen");
  first.paint(1000, 3);
  assert.equal(first.timers.length, 0, "stalled frames do not start the countdown");
  first.paint();
  assert.equal(first.timers[0].delay, 3000);
  first.timers[0].callback();
  assert.equal(first.elements[0].removed, true);
  assert.equal(visit({ storage }).elements.length, 0);
});

test("home page replays the intro on every load", () => {
  const storage = new Map();
  assert.equal(visit({ storage, home: true }).elements.length, 1);
  assert.equal(visit({ storage, home: true }).elements.length, 1);
  assert.equal(visit({ storage }).elements.length, 0);
});

test("reduced motion skips the intro; unavailable storage does not prevent it", () => {
  const storage = new Map();
  assert.equal(visit({ storage, reducedMotion: true }).elements.length, 0);
  assert.equal(storage.size, 0);
  const blocked = visit({ storageBlocked: true });
  assert.equal(blocked.elements.length, 1);
  assert.equal(blocked.warnings.length, 1);
});

test("main public pages include the intro assets", () => {
  for (const page of ["index.html", "music.html", "apparel.html", "about.html", "contact.html", "blog.html"]) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    assert.match(html, /href="intro\.css"/, page);
    assert.match(html, /<script src="intro\.js">/, page);
  }
});
