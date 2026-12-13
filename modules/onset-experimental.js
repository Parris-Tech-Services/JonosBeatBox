// EXPERIMENTAL ONLY. Not included in shipped HTML. Derived from detector bf4c04dbd74c193a5fb9276e85aed899b303fe10.
// Short-hop retrigger candidate; validate acoustic false positives before integration.
function createBeatDetector({ method = "rms", size = 32 } = {}) {
  if (!["flux", "rms"].includes(method)) throw new RangeError("Unknown onset method");
  const floor = new Float32Array(size);
  const previous = new Float32Array(size);
  const output = {
    bands: new Float32Array(size), ready: false, hit: false, bpm: 0, clipped: false
  };
  const intervals = [];
  let start, lastTime, lastHit = -Infinity, noise = 0, previousLevel = 0;
  let open = false, frames = 0;

  function process(now, level, peak, bands, sensitivity = 1) {
    if (bands.length !== size || now <= lastTime) throw new RangeError("Invalid audio frame");
    start ??= now;
    const elapsed = now - (lastTime ?? now);
    lastTime = now;
    output.clipped = peak >= 0.99;
    output.hit = false;
    const calibrating = now - start < 1500 || frames < 20;
    const threshold = Math.max(0.03, noise * 3) / Math.sqrt(Math.min(4, Math.max(0.25, sensitivity)));
    const excess = level - noise;
    const rising = level - previousLevel > threshold * 0.6 && peak > 0.03;
    previousLevel = level;
    open = !calibrating && excess > threshold * (open ? 0.45 : 1);
    const adapt = calibrating ? 1 / ++frames :
      !open && now - lastHit > 180 ? 1 - Math.exp(-elapsed / 3000) : 0;
    noise += adapt * (level - noise);
    let flux = 0;
    for (let index = 0; index < size; index++) {
      const value = bands[index];
      floor[index] += adapt * (value - floor[index]);
      const signal = Math.max(0, value - floor[index] * 1.5);
      flux += Math.max(0, signal - previous[index]);
      previous[index] = signal;
      output.bands[index] = open ? Math.min(1, signal / (threshold * 4)) : 0;
    }
    output.ready = !calibrating;
    const gap = now - lastHit;
    if (gap > 2000) {
      intervals.length = 0;
      output.bpm = 0;
    }
    if (open && rising && gap >= 100 && (method === "rms" || flux > threshold * 0.5)) {
      lastHit = now;
      output.hit = true;
      if (gap <= 2000) {
        intervals.push(gap);
        if (intervals.length > 7) intervals.shift();
        if (intervals.length >= 3) {
          const sorted = intervals.slice().sort((left, right) => left - right);
          output.bpm = Math.round(60000 / sorted[Math.floor(sorted.length / 2)]);
        }
      }
    }
    return output;
  }
  return process;
}

if (typeof module !== "undefined") module.exports = createBeatDetector;
