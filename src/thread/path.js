import * as THREE from 'three';

// The journey's centre line. Objects and the camera are placed from it; the glass tube is routed around it below.
export const END = 420;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function pathAt(z, out = new THREE.Vector3()) {
  const d = -z;
  const env = ss(0, 24, d) * (1 - ss(392, 418, d)) * (1 - 0.85 * ss(312, 334, d));
  return out.set(3 * Math.sin(d * 0.07) * env, 0.9 * Math.sin(d * 0.05) * env - 2.6 * Math.exp(-d * 0.45), z);
}
export const WATER_Y = -4;
export const PROJECT_Z = Array.from({ length: 7 }, (_, i) => -46 - i * 26);
export const SKILL_Z = -246;
export const EDU_Z = -292;
export const KNOT_Z = [-338, -354, -370];

/* ---------- the tube's route ----------
   Each loop circles one thing: in along its right side, once around, and out again on the right.
   y = heights at [entry, back, left, front, exit], relative to the centre line. Entry and exit differ so the tube never meets itself. */
export const FIBRE = { z: -243, half: 6 };
export const WHEEL_Z = -259;
export const POLE_Z = [-322, ...KNOT_Z, -386];
const loops = [
  { z: PROJECT_Z[0], rx: 4.2, rz: 4.2, y: [-1.7, 0.2, -1.6, -3.75, -0.7] },
  { z: PROJECT_Z[1], rx: 6.9, rz: 6.9, y: [-1.5, 0.6, -1.6, -3.5, -0.6] },
  { z: PROJECT_Z[2], rx: 6.0, rz: 4.6, y: [-1.2, 1.4, -1.8, -3.5, -0.2] },
  { z: PROJECT_Z[3], rx: 4.4, rz: 4.9, y: [0.3, 2.4, 0.9, 2.2, 1.1] },
  { z: PROJECT_Z[4], rx: 3.7, rz: 3.5, y: [-1.4, 1.5, -0.9, -3.0, -0.4] },
  { z: PROJECT_Z[5], rx: 3.6, rz: 3.4, y: [-1.9, -0.2, -1.6, -3.1, -0.9] },
  { z: PROJECT_Z[6], rx: 4.9, rz: 7.0, y: [-1.7, 0.5, -1.8, -3.4, -0.7] },
  { straight: [FIBRE.z + FIBRE.half, FIBRE.z - FIBRE.half] },
  { via: { z: -252.6, x: 3.7, y: 0.3 } }, // swing clear before circling the wheel
  { z: WHEEL_Z, rx: 3.3, rz: 3.0, y: [0.2, 1.1, -0.9, -2.9, -1.5] },
  // low, around the legs of each desk
  { z: EDU_Z + 4.2, x: 0.3, rx: 3.0, rz: 3.0, y: [-4.35, -4.2, -4.05, -3.9, -3.5] },
  { z: EDU_Z - 4.6, x: 0.3, rx: 3.0, rz: 3.0, y: [-4.15, -4.0, -3.85, -3.7, -3.2] },
  ...POLE_Z.map((z) => ({ z: z - 0.1, x: 0.28, rx: 0.88, rz: 0.88, y: [-1.55, -1.42, -1.3, -1.18, -1.05] })),
];
/* Points on the tube as { p, d }. d rises steadily along the tube and matches distance travelled, so it can drive the reveal. */
export const route = (() => {
  const out = [], put = (x, y, z, d) => out.push({ p: new THREE.Vector3(x, y, z), d });
  // Starts as a cable in the first phone's port.
  [[0.368, -2.783, 2.015], [0.47, -2.82, 2.55], [1.05, -2.9, 3.3], [2.1, -2.85, 3.0], [2.85, -2.6, 1.4], [2.75, -2.2, -1.2]].forEach((q, i) => put(...q, -1.5 + i * 0.9));
  let last = { z: -1.2, dx: 2.75, dy: 0, d: 3 };
  last.dy = -2.2 - pathAt(-1.2).y;
  const travel = (z, dx, dy, d) => {
    const n = Math.max(3, Math.round((last.z - z) / 3.2));
    for (let i = 1; i < n; i++) {
      const t = i / n, e = t * t * (3 - 2 * t), c = pathAt(last.z + (z - last.z) * t);
      put(c.x + last.dx + (dx - last.dx) * e, c.y + last.dy + (dy - last.dy) * e + Math.sin(t * Math.PI) * 0.35, c.z, last.d + (d - last.d) * t);
    }
  };
  loops.forEach((l) => {
    if (l.via) { const { z, x, y } = l.via, c = pathAt(z); travel(z, x, y, -z); put(c.x + x, c.y + y, z, -z); last = { z, dx: x, dy: y, d: -z }; return; }
    if (l.straight) {
      const [a, b] = l.straight; travel(a, 0, 0, -a);
      for (let i = 0; i <= 6; i++) { const z = a + ((b - a) * i) / 6, c = pathAt(z); put(c.x, c.y, z, -z); }
      last = { z: b, dx: 0, dy: 0, d: -b }; return;
    }
    const h = Math.min(2.4, l.rz * 0.8), ox = l.x || 0, c = pathAt(l.z), D = -l.z, N = 20;
    travel(l.z, ox + l.rx, l.y[0], D - h);
    for (let k = 0; k <= N; k++) {
      const th = Math.PI / 2 + (k / N) * Math.PI * 2, q = (k / N) * 4, i = Math.min(3, Math.floor(q)), e = (1 - Math.cos((q - i) * Math.PI)) / 2;
      put(c.x + ox + Math.sin(th) * l.rx, c.y + l.y[i] + (l.y[i + 1] - l.y[i]) * e, l.z + Math.cos(th) * l.rz, D - h + (k / N) * 2 * h);
    }
    last = { z: l.z, dx: ox + l.rx, dy: l.y[4], d: D + h };
  });
  // Ends around the last stool and into the second phone's port.
  const z = -END; travel(z + 0.4, 2.7, -2.7, END - 5);
  [[2.7, -2.7, 0.4], [2.3, -2.5, -1.5], [0, -2.2, -2.7], [-2.3, -2.1, -1.4], [-2.5, -2.3, 0.6], [-1.3, -2.4, 2.4], [0.9, -2.0, 2.8], [2.6, -1.4, 2.3], [3.35, -1.0, 1.1], [3.0, -0.86, 0.1], [2.4, -0.85, -0.1], [1.775, -0.85, -0.1]]
    .forEach((q, i) => put(q[0], q[1], z + q[2], END - 5 + (i * 5) / 11));
  return out;
})();

/* Stations: where the camera rests and what is on screen there.
   o = camera offset from the subject, l = look offset, sky = [zenith, horizon] */
const P = [
  ['#050a1c', '#343c86'], ['#04121c', '#0f6474'], ['#060c22', '#2250b4'], ['#10081e', '#6b3a63'],
  ['#03140f', '#0d6a52'], ['#120c1a', '#6f4c40'], ['#050c1f', '#2a4fa0'],
];
export const stations = [
  { id: 'intro', p: 0, z: -3, o: [-1.6, 2.3, 10.8], l: [0.3, -2.0, 1.2], sky: ['#040714', '#1c2c66'], rain: 1, sun: 0 },
  { id: 'about', p: 0.085, z: -16, o: [-3.2, 1.0, 9], l: [0.6, 0.3, -3], sky: ['#040714', '#23378a'], rain: 1, sun: 0 },
  ...PROJECT_Z.map((z, i) => ({
    id: `project-${i}`, p: 0.15 + i * 0.062, z,
    // Always left of the thread, so its near end leaves the frame on the right, clear of the text.
    o: [[-5.6, 3.0, 9.6], [-6.5, 4.4, 14.5], [-5.4, 1.6, 10.5], [-5.6, 1.7, 12.5], [-5.6, 1, 10.2], [-5.4, 1.2, 11], [-6, 1.6, 11.5]][i], l: [0, 0, 0], sky: P[i], rain: 0.9 - i * 0.07, sun: 0,
  })),
  { id: 'skills', p: 0.61, z: SKILL_Z, o: [-5, 1.0, 11], l: [0, 0, 0], sky: ['#0a0720', '#4b3a8e'], rain: 0.35, sun: 0 },
  { id: 'education', p: 0.7, z: EDU_Z, o: [-7.5, 1.8, 12], l: [0, -0.3, 0], sky: ['#061422', '#1b7884'], rain: 0.1, sun: 0.1 },
  ...KNOT_Z.map((z, i) => ({
    id: `role-${i}`, p: 0.79 + i * 0.05, z, o: [-3.6, -0.9, 7.4 + i * 0.6], l: [0.4, -0.3, 0],
    sky: [['#0c1430', '#8a4560'], ['#101a3a', '#b0566a'], ['#14224a', '#cc6a5e']][i], rain: 0, sun: 0.35 + i * 0.2,
  })),
  { id: 'contact', p: 0.985, z: -END, o: [-1.4, 0.7, 9.2], l: [0.4, -0.7, 0], sky: ['#1b3264', '#f0935f'], rain: 0, sun: 1 },
];
export const chapters = [
  { label: 'About', id: 'about' }, { label: 'Projects', id: 'project-0' }, { label: 'Skills', id: 'skills' },
  { label: 'Education', id: 'education' }, { label: 'Experience', id: 'role-0' }, { label: 'Contact', id: 'contact' },
];
export const chapterOf = (id) => id.startsWith('project') ? 'Projects' : id.startsWith('role') ? 'Experience'
  : chapters.find((c) => c.id === id)?.label ?? null;

/* The coolant takes the scene's own hue, made vivid, and dimmed where the hue is naturally bright. */
const coolantOf = (sky) => {
  const c = new THREE.Color(sky), q = c.getHSL({}); c.setHSL(q.h, 0.62 + 0.3 * q.s, 0.56);
  return c.multiplyScalar(1.9 / (1 + 0.8 * (0.21 * c.r + 0.72 * c.g + 0.07 * c.b)));
};
/* Camera keys: arrive slightly early, drift through the station, leave slightly late. */
const keys = stations.flatMap((s, i) => {
  const gap = Math.min(i ? s.p - stations[i - 1].p : 1, i < stations.length - 1 ? stations[i + 1].p - s.p : 1);
  const h = gap * 0.24, c = pathAt(s.z);
  const mk = (p, k) => ({
    p, sky: s.sky.map((x) => new THREE.Color(x)), tube: coolantOf(s.sky[1]), rain: s.rain, sun: s.sun,
    pos: new THREE.Vector3(c.x + s.o[0] * (1 - k * 0.1), c.y + s.o[1], s.z + s.o[2] - k * 0.9),
    look: new THREE.Vector3(c.x + s.l[0], c.y + s.l[1], s.z + s.l[2]),
  });
  if (i === 0) return [mk(0, 0), mk(h, 1)];
  if (i === stations.length - 1) return [mk(s.p - h, -1), mk(1, 1)];
  return [mk(s.p - h, -1), mk(s.p + h, 1)];
});
const tangent = (i, f) => {
  const a = keys[Math.max(0, i - 1)], b = keys[Math.min(keys.length - 1, i + 1)];
  return f(b).clone().sub(f(a)).divideScalar(b.p - a.p);
};
// Limit tangents to the slow (resting) side so the camera never overshoots a station.
keys.forEach((k, i) => {
  ['pos', 'look'].forEach((n) => {
    const t = tangent(i, (q) => q[n]);
    const mate = i % 2 ? keys[i - 1] : keys[i + 1];
    const rest = k[n].clone().sub(mate[n]).divideScalar(k.p - mate.p);
    k['t' + n] = t.lerp(rest, 0.85);
  });
});
export function sampleRig(p, out) {
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1].p) i++;
  const a = keys[i], b = keys[i + 1], h = b.p - a.p, t = Math.min(1, Math.max(0, (p - a.p) / h));
  const t2 = t * t, t3 = t2 * t, e = 3 * t2 - 2 * t3;
  ['pos', 'look'].forEach((n) => out[n].set(0, 0, 0)
    .addScaledVector(a[n], 1 - e).addScaledVector(b[n], e)
    .addScaledVector(a['t' + n], (t3 - 2 * t2 + t) * h).addScaledVector(b['t' + n], (t3 - t2) * h));
  out.top.lerpColors(a.sky[0], b.sky[0], e); out.horizon.lerpColors(a.sky[1], b.sky[1], e); out.tube.lerpColors(a.tube, b.tube, e);
  out.focus.lerpVectors(a.look, b.look, e);
  out.rain = a.rain + (b.rain - a.rain) * e; out.sun = a.sun + (b.sun - a.sun) * e;
}
export function stationAt(p) {
  let best = stations[0];
  for (const s of stations) if (Math.abs(s.p - p) < Math.abs(best.p - p)) best = s;
  const i = stations.indexOf(best), n = stations[p > best.p ? i + 1 : i - 1];
  // Between stations nothing is shown, so the 3D travel gets the screen to itself.
  return !n || Math.abs(best.p - p) < Math.abs(n.p - best.p) * 0.4 ? best.id : null;
}
