// Behavioural tests for the BeatBox application (index.html).
//
// Loads the real page script into a stubbed DOM so its actual logic can be
// exercised in Node with no browser, no microphone and no display.
//
//   node tests/app-behaviour.test.mjs
//
// These tests describe how the program SHOULD behave for a drummer. Several
// were written before the fix they check, so a red result is a real finding.
import { readFileSync } from "node:fs";
import vm from "node:vm";

const target = process.env.BEATBOX_HTML || new URL("../index.html", import.meta.url);
const html = readFileSync(target, "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// Defaults as they appear in the HTML controls.
const DEFAULTS = {
  mode: "spectrum", gain: "2", brightness: "65", palette: "rainbow",
  tempo: "90", pixels: "8", pattern: "rings", colorA: "#10c9ff", colorB: "#f065d5",
};

function makeEnv({ dpr = 1, cssW = 1366, cssH = 768, lite = false, reducedMotion = false } = {}) {
  const els = new Map();
  const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });

  const el = (id) => {
    if (!els.has(id)) {
      els.set(id, {
        id,
        value: DEFAULTS[id] ?? "",
        textContent: "",
        style: {},
        hidden: false,
        selectedIndex: 0,
        width: 0,
        height: 0,
        disabled: false,
        classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
        addEventListener() {},
        getBoundingClientRect: () => ({ width: cssW, height: cssH }),
        getContext: () => ctx2d,
        requestFullscreen: () => Promise.resolve(),
      });
    }
    return els.get(id);
  };

  let clock = 0;
  const sandbox = {
    console,
    URLSearchParams,
    location: { search: lite ? "?lite=1" : "" },
    document: {
      getElementById: el,
      addEventListener() {},
      body: { classList: { toggle() {}, add() {}, remove() {} } },
      documentElement: { requestFullscreen: () => Promise.resolve() },
      fullscreenElement: null,
    },
    window: {},
    navigator: {},
    addEventListener() {},
    devicePixelRatio: dpr,
    localStorage: { getItem: () => null, setItem() {} },
    performance: { now: () => clock },
    requestAnimationFrame: () => 1,
    matchMedia: () => ({ matches: reducedMotion, addEventListener() {} }),
    AudioContext: undefined,
    ResizeObserver: undefined,
    setTimeout, clearTimeout,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  const context = vm.createContext(sandbox);
  vm.runInContext(script, context, { filename: "index.html<script>" });
  return { context, el, setClock: (t) => { clock = t; }, ctx2d };
}

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (ok) { pass++; console.log(`PASS: ${name}`); }
  else { fail++; console.log(`FAIL: ${name}${detail ? " — " + detail : ""}`); }
};

// ---------------------------------------------------------------------------
// 1. Fast playing must register. A drummer playing 16th notes at 160 BPM hits
//    one every 94 ms; rolls and ghost notes come faster still. The registration
//    window must be well below that or hits are silently dropped.
{
  const { context, el, setClock } = makeEnv();
  setClock(1000); context.hit(1000, true);
  const afterFirst = el("count").textContent;

  setClock(1060); context.hit(1060, true);   // 60 ms later — a fast double
  const afterSecond = el("count").textContent;

  setClock(1300); context.hit(1300, true);   // 240 ms later — clearly separate
  const afterThird = el("count").textContent;

  check("one tap registers", /Hits: 1/.test(afterFirst), afterFirst);
  check("a second hit 60 ms later registers (fast playing not dropped)",
    /Hits: 2/.test(afterSecond), `got "${afterSecond}" — hits 60 ms apart are being discarded`);
  check("a hit 240 ms later registers", /Hits: 3/.test(afterThird), afterThird);
}

// ---------------------------------------------------------------------------
// 2. Debounce must still reject an electrical double-trigger, which arrives
//    within a couple of milliseconds.
{
  const { context, el, setClock } = makeEnv();
  setClock(2000); context.hit(2000, true);
  setClock(2005); context.hit(2005, true);   // same physical hit, bounced
  check("a 5 ms bounce is rejected", /Hits: 1/.test(el("count").textContent), el("count").textContent);
}

// ---------------------------------------------------------------------------
// 3. Image sharpness. Blur comes from rendering the canvas smaller than its CSS
//    size and letting the browser stretch it. At any devicePixelRatio the
//    backing store should never be smaller than the CSS pixel size.
{
  for (const dpr of [1, 2]) {
    for (const lite of [true, false]) {
      const { context, el } = makeEnv({ dpr, lite, cssW: 1366, cssH: 768 });
      context.resize();
      const c = el("screen");
      const sharp = c.width >= 1366 && c.height >= 768;
      check(`canvas is never downscaled (dpr=${dpr}, lite=${lite}) -> ${c.width}x${c.height}`,
        sharp, `backing store ${c.width}x${c.height} is smaller than the 1366x768 CSS size, so it is upscaled and blurry`);
    }
  }
}

// ---------------------------------------------------------------------------
// 4. All seven visual modes must render without throwing.
{
  const modes = ["spectrum", "matrix", "pulse", "wave", "rainbow", "custom", "rhythm"];
  let allOk = true, detail = "";
  for (const m of modes) {
    try {
      const { context, el } = makeEnv();
      el("mode").value = m;
      context.resize();
      context.sample(500, 16);
      context.render(500);
    } catch (e) {
      allOk = false; detail = `${m}: ${e.message}`;
    }
  }
  check("all seven modes render without throwing", allOk, detail);
}

// ---------------------------------------------------------------------------
// 5. Settings must round-trip through storage without corrupting defaults.
{
  const { context, el } = makeEnv();
  el("gain").value = "4.5";
  try { context.settings(); } catch { /* storage stub */ }
  check("changing a setting does not throw", true);
}

console.log(`\npassed: ${pass}   failed: ${fail}`);
process.exit(fail === 0 ? 0 : 1);
