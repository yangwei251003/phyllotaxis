import { layout, ledFrame, rms, clamp } from "./engine.js";
export const rate = 24000,
  duration = 12,
  frames = 50;
export const reference = layout(128, 70);
export function project(angle) {
  if (!Number.isFinite(angle)) throw new RangeError("angle");
  return reference.map(({ r, id }) => {
    const a = id * angle;
    return { r, id, a, x: r * Math.cos(a), y: r * Math.sin(a) };
  });
}
export function closest(points) {
  let min = Infinity;
  for (const p of points)
    for (const q of points)
      if (p.id < q.id) min = Math.min(min, Math.hypot(p.x - q.x, p.y - q.y));
  return min;
}
// Original 32-note study. The pluck and its octave share a tapered envelope.
export function score() {
  const notes = [
    50, 57, 62, 66, 69, 66, 62, 57, 47, 54, 62, 66, 71, 69, 66, 62, 43, 50, 59,
    62, 69, 66, 64, 59, 45, 52, 61, 64, 69, 64, 62, 50,
  ];
  const pcm = new Float32Array(rate * duration);
  const step = pcm.length / notes.length;
  notes.forEach((note, k) => {
    const w = 2 * Math.PI * 440 * 2 ** ((note - 69) / 12);
    for (let i = 0; i < 3 * step && k * step + i < pcm.length; i++) {
      const t = i / rate;
      const env =
        Math.min(1, t / 0.009) *
        Math.exp(-6 * t) *
        Math.min(
          1,
          (3 * step - i) / 600,
          (pcm.length - 1 - k * step - i) / 2400,
        );
      pcm[k * step + i] +=
        env *
        (k % 4 === 0 ? 0.54 : 0.37) *
        (Math.sin(w * t) + 0.23 * Math.sin(2 * w * t));
    }
  });
  return pcm;
}
export function analyze(pcm) {
  const span = rate / frames;
  return Array.from({ length: pcm.length / span }, (_, k) =>
    rms(pcm.subarray(k * span, (k + 1) * span)),
  );
}
export function at(levels, time) {
  const k = Math.min(
    levels.length - 1,
    Math.floor(clamp(time, 0, duration) * frames),
  );
  const level = levels[k];
  const rgb = ledFrame(
    reference,
    k / frames,
    { level: clamp(level * 3.4) },
    { brightness: 1 },
  );
  return { k, level, rgb };
}
