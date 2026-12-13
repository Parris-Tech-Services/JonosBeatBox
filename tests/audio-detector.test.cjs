const test = require("node:test");
const assert = require("node:assert/strict");
const createDetector = require("../audio-detector.js");

function simulate({ method, duration, bpm, background = 0.012, tone = false }) {
  const processFrame = createDetector({ method });
  const bands = new Float32Array(32);
  let seed = 97, maximumQuiet = 0, estimate = 0;
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const hits = [];
  for (let time = 0; time < duration; time += 10) {
    const phase = (time - 2000) % (60000 / bpm);
    const strike = bpm && time >= 2000 ? 0.14 * Math.exp(-phase / 32) : 0;
    const sustained = tone && time >= 2000 ? 0.08 : 0;
    const noise = background * (0.8 + random() * 0.4);
    const level = noise + strike + sustained;
    for (let index = 0; index < bands.length; index++) {
      bands[index] = noise * random() + strike / (index + 1) + (index === 3 ? sustained : 0);
    }
    const result = processFrame(time, level, level * 2, bands);
    if (result.hit) hits.push(time);
    if (!strike && !sustained) maximumQuiet = Math.max(maximumQuiet, ...result.bands);
    estimate = result.bpm;
  }
  assert.equal(maximumQuiet, 0);
  return { hits, estimate };
}

for (const method of ["flux", "rms"]) {
  for (const background of [0, 0.012]) {
    test(method + " five simulated minutes at background " + background, () => {
      assert.deepEqual(simulate({ method, duration: 300000, background }).hits, []);
    });
  }
  test(method + " sustained sound counts only its attack", () => {
    assert.deepEqual(simulate({ method, duration: 10000, tone: true }).hits, [2000]);
  });
  for (const bpm of [60, 90, 120, 160]) {
    test(method + " transient train at " + bpm, () => {
      const period = 60000 / bpm;
      const { hits, estimate } = simulate({ method, duration: 2000 + period * 16, bpm });
      assert.equal(hits.length, 16);
      hits.forEach((time, index) => assert.ok(Math.abs(time - 2000 - index * period) <= 10));
      assert.ok(Math.abs(estimate - bpm) <= 5);
    });
  }
}

test("flux rejects a level jump without spectral change and reports clipping", () => {
  const processFrame = createDetector();
  const bands = new Float32Array(32);
  for (let time = 0; time < 2000; time += 10) processFrame(time, 0, 0, bands);
  const result = processFrame(2000, 0.3, 1, bands);
  assert.ok(result.ready && result.clipped && !result.hit);
});

test("flux follows a 160 BPM sixteenth-note roll without collapse or runaway", () => {
  const processFrame = createDetector();
  const bands = new Float32Array(32);
  let seed = 97, hits = 0;
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  for (let time = 0; time <= 4000; time += 10) {
    const phase = time >= 2000 ? (time - 2000) % 93.75 : 93.75;
    const strike = time >= 2000 ? 0.14 * Math.exp(-phase / 32) : 0;
    const noise = 0.012 * (0.8 + random() * 0.4);
    const level = noise + strike;
    for (let index = 0; index < bands.length; index++) bands[index] = noise * random() + strike / (index + 1);
    if (processFrame(time, level, level * 2, bands).hit) hits++;
  }
  assert.ok(hits >= 20 && hits <= 23, "roll hits " + hits);
});
