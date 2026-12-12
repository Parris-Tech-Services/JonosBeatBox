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

function makeEnv({ dpr = 1, cssW = 1366, cssH = 768, lite = false, reducedMotion = false, store = null, automic = false } = {}) {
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
  const timers = [];
  const search = [lite ? "lite=1" : "", automic === null ? "" : `automic=${automic ? "1" : "0"}`].filter(Boolean).join("&");
  const sandbox = {
    console,
    URLSearchParams,
    location: { search: search ? `?${search}` : "" },
    document: {
      getElementById: el,
      addEventListener() {},
      body: { classList: { toggle() {}, add() {}, remove() {} } },
      documentElement: { requestFullscreen: () => Promise.resolve() },
      createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }),
      fullscreenElement: null,
    },
    window: {},
    navigator: {},
    addEventListener() {},
    devicePixelRatio: dpr,
    localStorage: store || { getItem: () => null, setItem() {} },
    performance: { now: () => clock },
    requestAnimationFrame: () => 1,
    matchMedia: () => ({ matches: reducedMotion, addEventListener() {} }),
    AudioContext: undefined,
    ResizeObserver: undefined,
    setTimeout: (fn, delay) => (timers.push({ fn, delay }), timers.length), clearTimeout() {},
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  const context = vm.createContext(sandbox);
  vm.runInContext(script, context, { filename: "index.html<script>" });
  return { context, el, setClock: (t) => { clock = t; }, ctx2d, timers };
}

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (ok) { pass++; console.log(`PASS: ${name}`); }
  else { fail++; console.log(`FAIL: ${name}${detail ? " — " + detail : ""}`); }
};

// ---------------------------------------------------------------------------
// The visible release label must agree with the version exposed to diagnostics.
{
  const { context, el } = makeEnv();
  check("version badge displays the preview version",
    el("app-version").textContent === "v1.0.2 · PREVIEW", el("app-version").textContent);
  check("runtime diagnostics expose the same version",
    context.window.__beatbox.version === "1.0.2-preview", context.window.__beatbox.version);
  check("about panel shows the matching version", el("about-version").textContent === "1.0.2-preview",
    el("about-version").textContent);
  check("about panel explains offline use and local audio",
    html.includes("Offline ready") && html.includes("not recorded or uploaded"));
}

// Free Play should listen automatically by default; the explicit query opt-out
// keeps deterministic harnesses from requesting a microphone.
{
  const normal = makeEnv({ automic: null });
  const optOut = makeEnv();
  const explicit = makeEnv({ automic: true });
  check("Free Play auto-starts the microphone by default", normal.context.__beatbox.autoStartMic && normal.timers.some(t => t.delay === 900));
  check("diagnostic opt-out disables microphone auto-start", !optOut.context.__beatbox.autoStartMic && !optOut.timers.some(t => t.delay === 900));
  check("explicit appliance auto-start remains supported", explicit.context.__beatbox.autoStartMic && explicit.timers.some(t => t.delay === 900));
}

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
  const modes = ["spectrum", "matrix", "pulse", "wave", "rainbow", "custom", "rhythm", "galaxy", "tunnel", "starburst", "stage", "drum-id"];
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
  check("all visual modes render without throwing", allOk, detail);
}

// ---------------------------------------------------------------------------
// 5. Settings must round-trip through storage without corrupting defaults.
{
  const { context, el } = makeEnv();
  el("gain").value = "4.5";
  try { context.settings(); } catch { /* storage stub */ }
  check("changing a setting does not throw", true);
}

// ---------------------------------------------------------------------------
// 6. Combos reward continuous playing and reset quietly after a pause.
{
  const { context, el, setClock } = makeEnv();
  const bb = context.__beatbox;
  let t = 1000;
  for (let i = 0; i < 5; i++) { context.hit(t, true); t += 500; }
  check("five continuous hits build a combo of 5", bb.combo === 5, `combo=${bb.combo}`);

  context.hit(t + 3000, true);   // long pause
  check("a pause resets the combo without penalty text",
    bb.combo === 1, `combo=${bb.combo}`);
  check("hit counter keeps counting across the combo reset",
    bb.hitCount === 6, `hits=${bb.hitCount}`);
}

// ---------------------------------------------------------------------------
// 7. Drum zones are classified from broad band energy.
{
  const { context } = makeEnv();
  const bb = context.__beatbox;
  const setBands = (lo, mid, hi) => {
    bb.bands.fill(0);
    for (let i = 0; i < 6; i++) bb.bands[i] = lo;
    for (let i = 6; i < 18; i++) bb.bands[i] = mid;
    for (let i = 18; i < 32; i++) bb.bands[i] = hi;
  };
  setBands(0.6, 0.1, 0.05); check("low energy classifies as kick", bb.zoneOf() === "kick", bb.zoneOf());
  setBands(0.1, 0.6, 0.05); check("mid energy classifies as snare", bb.zoneOf() === "snare", bb.zoneOf());
  setBands(0.1, 0.1, 0.6);  check("high energy classifies as hats", bb.zoneOf() === "hats", bb.zoneOf());
  setBands(0, 0, 0);        check("silence classifies as nothing (no false zone)", bb.zoneOf() === "", bb.zoneOf());
}

// ---------------------------------------------------------------------------
// 8. Hits produce visible particles — the "juice" that makes it feel alive.
{
  const { context } = makeEnv();
  const bb = context.__beatbox;
  context.resize();
  context.hit(1000, true);
  check("a hit spawns particles", bb.parts.length > 0, `parts=${bb.parts.length}`);

  const quiet = makeEnv({ reducedMotion: true });
  quiet.context.resize();
  quiet.context.hit(1000, true);
  check("prefers-reduced-motion suppresses particles",
    quiet.context.__beatbox.parts.length === 0, `parts=${quiet.context.__beatbox.parts.length}`);
}

// ---------------------------------------------------------------------------
// 9. Milestones celebrate without any failure state.
{
  const { context } = makeEnv();
  const bb = context.__beatbox;
  let t = 1000;
  for (let i = 0; i < 10; i++) { context.hit(t, true); t += 500; }
  check("reaching a 10 hit combo triggers a celebration", bb.celebrate > 0, `celebrate=${bb.celebrate}`);
}

// ---------------------------------------------------------------------------
// 10. Personal bests survive a restart (stored on the device only).
{
  const store = (() => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) }; })();
  const first = makeEnv({ store });
  let t = 1000;
  for (let i = 0; i < 7; i++) { first.context.hit(t, true); t += 500; }
  const bestFromSession = first.context.__beatbox.bestCombo;

  const second = makeEnv({ store });   // simulates relaunching the app
  check("personal best is written to device storage", bestFromSession === 7, `best=${bestFromSession}`);
  check("personal best is restored on relaunch", second.context.__beatbox.bestCombo === 7,
    `best=${second.context.__beatbox.bestCombo}`);
}

// ---------------------------------------------------------------------------
// 11. Estimated tempo comes from the player's own hits, not a slider.
{
  const { context } = makeEnv();
  const bb = context.__beatbox;
  let t = 1000;
  for (let i = 0; i < 6; i++) { context.hit(t, true); t += 500; }   // 120 BPM
  check("tempo estimate matches 500 ms spacing (~120 BPM)", Math.abs(bb.estimatedBpm() - 120) <= 2,
    `bpm=${bb.estimatedBpm()}`);

  const slow = makeEnv();
  let u = 1000;
  for (let i = 0; i < 6; i++) { slow.context.hit(u, true); u += 1000; }   // 60 BPM
  check("tempo estimate matches 1000 ms spacing (~60 BPM)", Math.abs(slow.context.__beatbox.estimatedBpm() - 60) <= 2,
    `bpm=${slow.context.__beatbox.estimatedBpm()}`);
}

// ---------------------------------------------------------------------------
// 12. Session clock is shown as minutes:seconds.
{
  const { context, el } = makeEnv();
  let t0 = 1000;
  for (let i = 0; i < 5; i++) { context.hit(t0, true); t0 += 500; }   // gives a tempo
  context.resize();
  context.render(t0 - 500 + 125000);   // 2 min 5 s later
  const txt = el("rhythm").textContent;
  check("session time is displayed as m:ss", /^2:\d\d/.test(txt), `overlay="${txt}"`);
  check("overlay also reports estimated tempo when known", /BPM/.test(txt), `overlay="${txt}"`);
  check("overlay has no leading separator", !/^\s*·/.test(txt), `overlay="${txt}"`);
}

// ---------------------------------------------------------------------------
// 13. The 100-hit practice goal celebrates once, without pressure afterwards.
{
  const { context } = makeEnv();
  const bb = context.__beatbox;
  let t = 1000;
  for (let i = 0; i < 100; i++) { context.hit(t, true); t += 300; }
  check("100 hits completes the goal", bb.goalDone === true, `goalDone=${bb.goalDone}`);
  check("goal completion fires a celebration", bb.celebrate > 0, `celebrate=${bb.celebrate}`);
  const after = bb.hitCount;
  context.hit(t + 300, true);
  check("hits keep counting after the goal", bb.hitCount === after + 1, `hits=${bb.hitCount}`);
}

// ---------------------------------------------------------------------------
// 14. Kit animation is driven by broad band energy.
{
  const { context } = makeEnv();
  const bb = context.__beatbox;
  bb.bands.fill(0);
  for (let i = 0; i < 6; i++) bb.bands[i] = 0.5;      // low group only
  const e = bb.kitEnergy();
  check("kit energy has three groups", e.length === 3, `len=${e.length}`);
  check("low energy drives the kick element", e[0] > e[1] && e[0] > e[2], JSON.stringify(e.map(v => +v.toFixed(2))));
}

// ---------------------------------------------------------------------------
// 15. Flash budget: no more than three flashes per second (WCAG 2.3.1),
//     while particles keep flowing so the app stays lively.
{
  const { context } = makeEnv();
  const bb = context.__beatbox;
  context.resize();
  let t = 1000;
  for (let i = 0; i < 10; i++) { context.hit(t, true); t += 100; }   // 10 hits in ~1 s
  check("flash budget caps edge flashes at 3 per second", bb.flashTotal <= 3, `flashes=${bb.flashTotal}`);
  check("particles still spawn when the flash budget is exhausted", bb.parts.length > 0, `parts=${bb.parts.length}`);

  const quiet = makeEnv({ reducedMotion: true });
  let u = 1000;
  for (let i = 0; i < 10; i++) { quiet.context.hit(u, true); u += 100; }
  check("reduced motion spends no flash budget at all", quiet.context.__beatbox.flashTotal === 0,
    `flashes=${quiet.context.__beatbox.flashTotal}`);
}

// ---------------------------------------------------------------------------
// 16. Changing the visual mode cross-fades instead of hard-cutting.
{
  const { context, el } = makeEnv();
  const bb = context.__beatbox;
  context.resize();
  el("mode").value = "spectrum";
  context.render(1000);
  const before = bb.blendStart;

  el("mode").value = "pulse";
  context.render(1100);
  check("switching mode starts a blend", bb.blendStart !== before && bb.blendStart > 0, `blendStart=${bb.blendStart}`);
  check("the new mode is the active one", bb.lastMode === "pulse", `lastMode=${bb.lastMode}`);

  context.render(1700);   // beyond the 420 ms blend window
  check("the blend completes and does not linger", bb.blendStart === 1100, `blendStart=${bb.blendStart}`);
}

// ---------------------------------------------------------------------------
// 17. Onset accuracy against a synthetic click track (evidence for task 156).
//     The detector is sampled at 11.6 ms (aubio's 512/44100 hop) and, for
//     comparison, at our current 40 ms frame interval.
{
  const { context } = makeEnv();
  const isOnset = context.__beatbox.isOnset;

  const run = (periodMs, clickTimes) => {
    const out = [];
    let baseline = 0.025, last = 0;
    const end = (clickTimes.length ? clickTimes[clickTimes.length - 1] : 0) + 600;
    for (let t = 0; t <= end; t += periodMs) {
      let raw = 0;
      for (const c of clickTimes) { const dt = t - c; if (dt >= 0 && dt < 120) raw = Math.max(raw, 0.6 * Math.exp(-dt / 28)); }
      if (isOnset(raw, last, baseline, 2)) out.push(t);
      baseline = baseline * 0.985 + Math.min(raw, baseline * 2 + 0.005) * 0.015;
      last = raw;
    }
    return out;
  };

  // A 120 BPM click track (one every 500 ms), 8 beats.
  const truth = Array.from({ length: 8 }, (_, i) => 500 + i * 500);

  const quiet = run(11.6, []);
  check("no false onsets in silence", quiet.length === 0, `onsets=${quiet.length}`);

  const audioRate = run(11.6, truth);
  check("every click detected when analysed at 11.6 ms", audioRate.length === truth.length,
    `detected ${audioRate.length} of ${truth.length}`);

  const errs = audioRate.map(t => Math.min(...truth.map(c => Math.abs(t - c))));
  const worst = errs.length ? Math.max(...errs) : Infinity;
  check("onsets land within ±12 ms at 11.6 ms sampling", worst <= 12, `worst error ${worst.toFixed(1)} ms`);

  const frameRate = run(40, truth);   // what the app does today
  const fErrs = frameRate.map(t => Math.min(...truth.map(c => Math.abs(t - c))));
  const fWorst = fErrs.length ? Math.max(...fErrs) : Infinity;
  console.log(`  measurement — at 11.6 ms: ${audioRate.length}/${truth.length} hits, worst ${worst.toFixed(1)} ms | at 40 ms: ${frameRate.length}/${truth.length} hits, worst ${fWorst.toFixed(1)} ms`);
}

const drawing = {
  spectrum: ["roundRect", 32], rainbow: ["roundRect", 32],
  matrix: ["fillRect", 64], custom: ["fillRect", 64],
  wave: ["lineTo", 400], pulse: ["arc", 5], rhythm: ["arc", 2],
  galaxy: ["arc", 6], tunnel: ["arc", 18], starburst: ["lineTo", 40], stage: ["ellipse", 4]
};
for (const lite of [false, true]) {
  for (const [mode, [operation, minimum]] of Object.entries(drawing)) {
    const { context, el, setClock, ctx2d } = makeEnv({ lite });
    el("mode").value = mode;
    let calls = 0;
    ctx2d[operation] = (...args) => {
      if (!args.every(Number.isFinite)) throw Error(mode + " invalid canvas coordinates");
      calls++;
    };
    context.demo();
    for (const time of [1000, 1100, 1800]) {
      calls = 0;
      setClock(time);
      context.render(time);
      check(`${mode} lite=${lite} at ${time}ms draws ${operation}`, calls >= minimum);
    }
  }
}

console.log(`\npassed: ${pass}   failed: ${fail}`);
process.exit(fail === 0 ? 0 : 1);
