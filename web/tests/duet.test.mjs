import test from "node:test";
import assert from "node:assert/strict";
import {
  reference,
  project,
  closest,
  rate,
  duration,
  score,
  analyze,
  at,
} from "../duet.js";
import { GOLDEN_ANGLE, rms } from "../engine.js";
test("golden control matches reference and 144 degrees repeats every fifth LED", () => {
  assert.deepEqual(project(GOLDEN_ANGLE), reference);
  const b = project((144 * Math.PI) / 180);
  assert.ok(closest(reference) > closest(b) * 4);
  for (const { id, r, y } of b) {
    assert.equal(r, reference[id].r);
    if (id % 5 === 0) assert.ok(Math.abs(y) < 1e-9);
  }
});
test("PCM has headroom and the frame uses the actual 20 ms window after seeking", () => {
  const pcm = score();
  assert.equal(pcm.length, rate * duration);
  assert.ok(pcm.every((x) => Math.abs(x) < 1));
  assert.equal(pcm.at(-1), 0);
  const levels = analyze(pcm);
  const initial = at(levels, 0);
  assert.ok(initial.level > 0.1);
  assert.equal(at(levels, 1).level, rms(pcm.slice(rate, rate + 480)));
  assert.equal(at(levels, duration).k, 599);
  assert.deepEqual(at(levels, -1), initial);
  assert.deepEqual(at(analyze(score()), 0), initial);
  assert.notDeepEqual(at(levels, 1).rgb, initial.rgb);
});
