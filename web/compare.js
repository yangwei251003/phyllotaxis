import { GOLDEN_ANGLE } from "./engine.js";
import {
  reference,
  project,
  closest,
  score,
  rate,
  duration,
  analyze,
  at,
} from "./duet.js";
const el = (id) => document.getElementById(id);
const pcm = score(),
  levels = analyze(pcm);
let other,
  position = 0,
  started,
  ctx,
  buffer,
  source,
  raf;
const play = el("play"),
  seek = el("seek"),
  slider = el("angle");
function draw(id, points, colors) {
  const c = el(id).getContext("2d");
  c.clearRect(0, 0, 720, 720);
  c.strokeStyle = "#29443a";
  for (const r of [84, 168, 252, 336]) {
    c.beginPath();
    c.arc(360, 360, r, 0, 2 * Math.PI);
    c.stroke();
  }
  c.globalCompositeOperation = "lighter";
  for (const { id, x, y } of points) {
    const X = x * 4.8 + 360,
      Y = 360 - y * 4.8;
    const tint = colors[id]
      .map((v) => Math.min(255, Math.round(v * 1.7 + 24)))
      .join(",");
    const g = c.createRadialGradient(X, Y, 7, X, Y, 33);
    g.addColorStop(0, "rgba(" + tint + ",.46)");
    g.addColorStop(1, "rgba(" + tint + ",0)");
    c.fillStyle = g;
    c.fillRect(X - 33, Y - 33, 66, 66);
    c.fillStyle = "rgb(" + tint + ")";
    c.beginPath();
    c.arc(X, Y, 10, 0, Math.PI * 2);
    c.fill();
  }
}
function render(t) {
  const frame = at(levels, t);
  draw("left", reference, frame.rgb);
  draw("right", other, frame.rgb);
  seek.value = t;
  el("time").textContent = t.toFixed(2) + " / 12 s";
  const w = el("wave").getContext("2d");
  w.clearRect(0, 0, 1200, 90);
  for (let i = 0; i < levels.length; i += 2) {
    const h = 2 + levels[i] * 124;
    w.fillStyle = i <= frame.k ? "#d9ff96" : "#659580";
    w.fillRect(i * 2, 45 - h, 3, h * 2);
  }
}
function now() {
  return source ? Math.min(duration, ctx.currentTime - started) : position;
}
function tune(value) {
  const gold = value === "gold";
  const deg = gold ? (GOLDEN_ANGLE * 180) / Math.PI : Number(value);
  slider.value = deg;
  slider.setAttribute(
    "aria-valuetext",
    gold ? "黄金角" : deg.toFixed(2) + " 度",
  );
  other = project(gold ? GOLDEN_ANGLE : (deg * Math.PI) / 180);
  el("degrees").textContent = deg.toFixed(gold ? 4 : 2) + "°";
  for (const b of document.querySelectorAll("[data-value]"))
    b.setAttribute("aria-pressed", String(b.dataset.value === value));
  el("nearB").textContent = "最近间距 " + closest(other).toFixed(2) + " mm";
  el("why").textContent = gold
    ? "现在两盘完全重合。试试 137°，微小的角度差会随灯号累积。"
    : deg === 144
      ? "每隔 5 盏灯恰好转过两圈，右盘形成五条光束。轻推滑块，看直线渐渐弯曲。"
      : "排到第 128 盏灯时，右盘累计比左盘" +
        (deg > 137.5078 ? "多" : "少") +
        "转了 " +
        Math.abs((deg - (GOLDEN_ANGLE * 180) / Math.PI) * 127).toFixed(1) +
        "°。";
  render(now());
}
function stop(t) {
  position = t;
  cancelAnimationFrame(raf);
  if (source) {
    source.onended = null;
    source.stop();
    source.disconnect();
    source = null;
  }
  play.textContent = t === duration ? "重播" : "播放";
  render(position);
}
function animate() {
  render(now());
  raf = requestAnimationFrame(animate);
}
function start(t) {
  source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.onended = () => stop(duration);
  const clock = ctx.currentTime;
  started = clock - t;
  source.start(clock, t);
  play.textContent = "暂停";
  animate();
}
play.onclick = async () => {
  if (source) return stop(now());
  try {
    play.disabled = true;
    ctx ??= new AudioContext();
    await ctx.resume();
    if (!buffer) {
      buffer = ctx.createBuffer(1, pcm.length, rate);
      buffer.copyToChannel(pcm, 0);
    }
    el("err").textContent = "";
    start(position >= duration ? 0 : position);
  } catch {
    stop(position);
    el("err").textContent =
      "未能启动声音，请检查浏览器播放权限。仍可拖动波形逐帧观察。";
  } finally {
    play.disabled = false;
  }
};
seek.oninput = () => {
  const active = !!source;
  stop(Number(seek.value));
  if (active && position < duration) start(position);
};
el("reset").onclick = () => stop(0);
window.addEventListener("pagehide", () => stop(now()));
slider.oninput = () => tune(slider.value);
for (const b of document.querySelectorAll("[data-value]"))
  b.onclick = () => tune(b.dataset.value);
el("nearA").textContent = "最近间距 " + closest(reference).toFixed(2) + " mm";
tune("144");
