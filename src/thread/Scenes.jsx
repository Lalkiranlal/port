import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { EDU_Z, END, FIBRE, KNOT_Z, POLE_Z, PROJECT_Z, WHEEL_Z, pathAt } from './path';
import { coolantMaterial, weathered } from './shaders';
import { bells } from './ambient';
import { Nudge, flameMaterial, lamps, pointer, ripple, rippleAt, useTouch } from './touch';
import { Bob, Model, Near, canvasTexture, opening, rnd, strand, useModel, waterAt } from './kit';

const body = new THREE.MeshStandardMaterial({ color: '#0d0e12', roughness: 0.28, metalness: 0.7 });
const halo = new THREE.SpriteMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  map: canvasTexture(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.18, '#999'); g.addColorStop(0.5, '#2a2a2a'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }) });
const wire = new THREE.MeshStandardMaterial({ color: '#23211f', roughness: 0.5, metalness: 0.8 });

/* ---------- shared props ---------- */
const steel = new THREE.MeshStandardMaterial({ color: '#c9ced6', roughness: 0.22, metalness: 1 });
const rubber = new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 0.55, metalness: 0.1 });
/* USB-C plug, seated in the port on the phone's bottom edge. Drawn in the phone's own space. */
function Plug() {
  return <group position={[0, -2.5, 0]}>
    <mesh material={rubber} position={[0, 0.004, 0]}><boxGeometry args={[0.52, 0.012, 0.17]} /></mesh>
    <RoundedBox args={[0.44, 0.3, 0.13]} radius={0.06} smoothness={4} position={[0, -0.08, 0]} material={steel} />
    <RoundedBox args={[0.66, 0.78, 0.32]} radius={0.1} smoothness={4} position={[0, -0.58, 0]} material={rubber} />
    <mesh position={[0, -0.5, 0.163]}><planeGeometry args={[0.2, 0.035]} /><meshBasicMaterial color={[0.5, 1.7, 3.2]} toneMapped={false} /></mesh>
    {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0, -1.02 - i * 0.11, 0]} material={rubber}><cylinderGeometry args={[0.2 - i * 0.012, 0.19 - i * 0.012, 0.075, 20]} /></mesh>)}
    <mesh position={[0, -1.22, 0]} material={rubber}><cylinderGeometry args={[0.145, 0.135, 0.52, 20]} /></mesh></group>;
}
const UI = '-apple-system, "SF Pro Text", Roboto, "Segoe UI", sans-serif', ASK = ['Can you build', 'this for us?'];
const pill = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
const smooth = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const bar = (x, W, time) => { x.fillStyle = '#e9e6e0'; x.textAlign = 'left'; x.font = `600 25px ${UI}`; x.fillText(time, 44, 58); x.lineWidth = 2; x.strokeStyle = '#8b8a88'; pill(x, W - 88, 38, 42, 21, 6); x.stroke(); pill(x, W - 84, 42, 25, 13, 3); x.fill(); x.fillStyle = '#8b8a88'; x.fillRect(W - 43, 44, 3, 9); };
/* The sender's screen: a message goes out, waits, and lands. t follows the opening shot. */
function drawSender(x, t) {
  x.setTransform(1.5, 0, 0, 1.5, 0, 0); x.fillStyle = '#07080c'; x.fillRect(0, 0, 512, 1040); bar(x, 512, '2:47');
  x.fillStyle = '#23262f'; x.beginPath(); x.arc(256, 150, 38, 0, 7); x.fill(); x.fillStyle = '#e9e6e0'; x.textAlign = 'center'; x.font = `500 34px ${UI}`; x.fillText('K', 256, 162); x.font = `500 24px ${UI}`; x.fillText('Kiran', 256, 222);
  x.fillStyle = '#1b1e26'; x.fillRect(0, 252, 512, 1.5);
  const up = smooth(opening.send, opening.send + 0.45, t), sent = smooth(opening.delivered, opening.delivered + 0.35, t), go = smooth(opening.send + 0.4, opening.delivered, t);
  x.strokeStyle = '#2b2f3a'; x.lineWidth = 2; pill(x, 36, 926, 440, 62, 31); x.stroke(); x.textAlign = 'left'; x.font = `400 26px ${UI}`; x.fillStyle = up > 0.05 ? '#5c606b' : '#e9e6e0'; x.fillText(up > 0.05 ? 'Message' : ASK.join(' '), 62, 966);
  if (up <= 0) return;
  const y = 640 + (1 - up) * 230; x.globalAlpha = up; x.fillStyle = '#2f5be0'; pill(x, 154, y, 322, 128, 34); x.fill(); x.fillStyle = '#fff'; x.font = `400 36px ${UI}`; ASK.forEach((l, i) => x.fillText(l, 186, y + 54 + i * 44));
  x.textAlign = 'right'; x.font = `500 27px ${UI}`; x.fillStyle = '#9da1ac'; x.globalAlpha = up * (1 - sent); x.fillText('Sending', 468, y + 172); x.fillStyle = '#20242e'; x.fillRect(154, y + 146, 190, 3); x.fillStyle = '#7da0ff'; x.fillRect(154, y + 146, 190 * go, 3);
  x.globalAlpha = sent; x.fillStyle = '#f3efe7'; x.fillText('Delivered', 468, y + 172); x.globalAlpha = 1;
}
/* The other phone, on its side: the same message, arrived. */
function drawReceiver(x) {
  x.setTransform(1.5, 0, 0, 1.5, 0, 0); x.fillStyle = '#0b0a0c'; x.fillRect(0, 0, 512, 1040); x.translate(256, 520); x.rotate(Math.PI / 2); x.translate(-520, -256); bar(x, 1040, '6:12');
  x.fillStyle = '#272b34'; pill(x, 270, 128, 500, 150, 38); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = `400 44px ${UI}`; ASK.forEach((l, i) => x.fillText(l, 316, 190 + i * 54));
  x.textAlign = 'center'; x.font = `500 46px ${UI}`; x.fillStyle = '#f3efe7'; x.fillText('Delivered', 520, 366);
}
function Phone({ done, plug, ...props }) {
  const ref = useRef(), glow = useRef(), h = useTouch(ref, 1.3, [0, 0, 0], () => rippleAt(ref.current, 0.7)), at = useMemo(() => ({ v: new THREE.Vector3(), k: 0, drawn: -1 }), []);
  const map = useMemo(() => canvasTexture(768, 1560, (x) => (done ? drawReceiver(x) : drawSender(x, 0))), [done]);
  useEffect(() => { if (!done) opening.set = true; }, [done]);
  useFrame(({ camera, clock }, d) => {
    const t = opening.t; let buzz = h.hit && h.v < 0.9;
    if (done) at.k = THREE.MathUtils.damp(at.k, camera.position.distanceTo(ref.current.getWorldPosition(at.v)) < 14 ? 1 : 0, 1.6, d);
    else {
      at.k = smooth(opening.wake, opening.wake + 0.5, t); if (t > opening.delivered && t < opening.delivered + 0.3) buzz = true;
      if (at.drawn < opening.end && t - at.drawn > 0.03) { drawSender(map.image.getContext('2d'), t); map.needsUpdate = true; if (at.drawn < opening.delivered && t >= opening.delivered) rippleAt(ref.current, 1.2); at.drawn = t; }
    }
    glow.current.emissiveIntensity = 0.02 + 0.85 * at.k + h.v * 0.6; ref.current.children[0].position.x = buzz ? Math.sin(clock.elapsedTime * 160) * 0.015 : 0;
  });
  return <group ref={ref} {...props}><group><RoundedBox args={[2.5, 5, 0.24]} radius={0.11} smoothness={5} material={body} />{plug && <Plug />}
    <mesh position={[0, 0, 0.124]}><planeGeometry args={[2.32, 4.8]} /><meshStandardMaterial ref={glow} color="#000" roughness={0.12} emissive="#fff" emissiveMap={map} /></mesh></group></group>;
}
/* A storm lantern. It catches as you come near, flares when touched, and the scene's warm light comes from it.
   `hang` gives it that much wire above, and it swings. Sizes are true to the furniture at s = 3.6. */
function Lantern({ s = 3.6, lit, hang = 0, turn = 0.6, ...props }) {
  const ref = useRef(), swing = useRef(), halo2 = useRef(), top = hang ? -hang - 0.294 * s : 0;
  const flame = useMemo(flameMaterial, []), me = useMemo(() => ({ level: 0, on: 0, at: new THREE.Vector3(), a: 0, v: 0, seed: Math.random() }), []);
  me.ref = ref;
  const h = useTouch(ref, Math.max(0.5, 0.2 * s), [0, 0.14 * s, 0], () => { me.v += (pointer.ray.ray.direction.x > 0 ? 1 : -1) * 1.1; });
  useEffect(() => { lamps.add(me); return () => lamps.delete(me); }, [me]);
  useFrame(({ clock, camera }, dt) => {
    const d = Math.min(dt, 0.033), t = clock.elapsedTime + me.seed * 50, near = camera.position.distanceTo(me.at) < 17 + me.seed * 7;
    ref.current.getWorldPosition(me.at);
    me.on = THREE.MathUtils.damp(me.on, near ? 1 : 0.3, 2.2, d);
    const flick = 1 + 0.05 * Math.sin(t * 11) + 0.04 * Math.sin(t * 17.3) + 0.06 * Math.sin(t * 2.3) * Math.sin(t * 5.1);
    me.level = me.on * (lit ? lit() : 1) * flick * (1 + 0.75 * h.v);
    if (hang) { me.v += (-(9.8 / (hang + 0.6)) * me.a - 0.35 * me.v + 0.10 * Math.sin(t * 0.8) * Math.sin(t * 0.31)) * d; me.a += me.v * d; swing.current.rotation.z = me.a; }
    flame.uniforms.uK.value = me.level; flame.uniforms.uSeed.value = me.seed; flame.uniforms.uLean.value = h.v * Math.sin(t * 6) * 0.5 - me.v * 0.6;
    halo2.current.scale.setScalar(0.13 + 0.10 * me.level); halo2.current.material.opacity = 0.34 * Math.min(1.3, me.level);
  });
  const g = useMemo(() => hang && new THREE.CylinderGeometry(0.008, 0.008, hang, 6).translate(0, -hang / 2, 0), [hang]);
  const glow = useMemo(() => halo.clone(), []);
  return <group {...props}><group ref={swing}>{hang > 0 && <mesh geometry={g} material={wire} />}
    <group ref={ref} position={[0, top, 0]} rotation={[0, turn, 0]}><group scale={s}><Model name="Lantern_01" />
      <mesh position={[0, 0.072, 0]} material={flame} renderOrder={4} frustumCulled={false}><planeGeometry /></mesh><sprite ref={halo2} position={[0, 0.092, 0]} material={glow} /></group></group></group></group>;
}
/* Trunk with a lid that lifts under the cursor. */
function Trunk({ s = 4, ...props }) {
  const ref = useRef(), lid = useMemo(() => ({ parts: [] }), []), h = useTouch(ref, 0.36 * s, [0, 0.2 * s, 0]);
  const tweak = (o) => { lid.parts = []; o.traverse((m) => { if (/_(lid|latch)$/.test(m.name)) lid.parts.push({ m, p: m.position.clone(), q: m.quaternion.clone() }); }); };
  useFrame(() => { const a = -0.42 * h.v * h.v * (3 - 2 * h.v), c = Math.cos(a), n = Math.sin(a), Y = 0.31, Z = -0.196; lid.parts.forEach(({ m, p, q }) => { const y = p.y - Y, z = p.z - Z; m.position.set(p.x, Y + y * c - z * n, Z + y * n + z * c); m.quaternion.setFromAxisAngle(X, a).multiply(q); }); });
  return <group ref={ref} {...props}><Model name="wooden_crate_01" s={s} tweak={tweak} /></group>;
}
const X = new THREE.Vector3(1, 0, 0);
/* A 1990s laptop showing a real screenshot of one of the live projects. */
function Laptop({ screen, position, rotation, s }) {
  const ref = useRef(), live = useMemo(() => ({ lid: [], mat: null }), []), h = useTouch(ref, 0.36 * s, [0, 0.25 * s, 0]);
  useFrame(() => { if (live.mat) live.mat.emissiveIntensity = 0.7 + h.v * 0.7; const a = 0.16 - 0.16 * h.v, c = Math.cos(a), n = Math.sin(a), Y = 0.085, Z = -0.2; live.lid.forEach(({ m, p, q }) => { const y = p.y - Y, z = p.z - Z; m.position.set(p.x, Y + y * c - z * n, Z + y * n + z * c); m.quaternion.setFromAxisAngle(X, a).multiply(q); }); });
  const map = useTexture(`/world/screen-${screen}.webp`);
  const tweak = (o) => o.traverse((m) => {
    if (m.name === 'classic_laptop_screen') live.lid = [{ m, p: m.position.clone(), q: m.quaternion.clone() }];
    if (!m.isMesh || !/screen/.test(m.material.name)) return;
    const g = m.geometry.clone(), p = g.attributes.position; g.computeBoundingBox(); const b = g.boundingBox, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - b.min.x) / (b.max.x - b.min.x); uv[i * 2 + 1] = (p.getY(i) - b.min.y) / (b.max.y - b.min.y); }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    m.geometry = g; m.material = new THREE.MeshStandardMaterial({ color: '#000', roughness: 0.35, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.7 }); live.mat = m.material;
  });
  return <group ref={ref} position={position} rotation={rotation}><Model name="classic_laptop" tweak={tweak} s={s} /></group>;
}

/* ---------- paper: printed text on scanned stock, scanned creases, and a real bend in every sheet ---------- */
const SERIF = 'Georgia, "Times New Roman", serif', SANS = 'Helvetica, Arial, sans-serif';
function usePaper() {
  const [stock, crease] = useTexture(['/world/paper.webp', '/world/paper-crease.webp']);
  crease.wrapS = crease.wrapT = THREE.RepeatWrapping; crease.anisotropy = 8;
  return { stock, crease };
}
/* Lay the print down, then let the paper show through it: fibre, uneven toning at the edges, and a fold or two. */
function printed(w, h, stock, seed, draw) {
  return canvasTexture(w, h, (x) => {
    const r = rnd(seed); x.fillStyle = ['#f3f0e8', '#efe9db', '#f5f4f0', '#ece4d2'][seed % 4]; x.fillRect(0, 0, w, h);
    x.globalAlpha = 0.86; draw(x, w, h, r); x.globalAlpha = 1;
    x.globalCompositeOperation = 'multiply'; x.drawImage(stock.image, 0, 0, w, h);
    const g = x.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.75); g.addColorStop(0, '#fff'); g.addColorStop(1, '#d9cbb0'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'source-over';
    [0.335, 0.667].forEach((k) => { const y = h * k + (r() - 0.5) * 6, l = x.createLinearGradient(0, y - 9, 0, y + 9); l.addColorStop(0, 'rgba(70,55,35,0)'); l.addColorStop(0.48, 'rgba(70,55,35,.20)'); l.addColorStop(0.54, 'rgba(255,255,250,.5)'); l.addColorStop(1, 'rgba(255,255,250,0)'); x.fillStyle = l; x.fillRect(0, y - 9, w, 18); });
  });
}
const wrapText = (x, text, X, y, w, lh) => { let line = ''; text.split(' ').forEach((t) => { if (x.measureText(line + t).width > w) { x.fillText(line, X, y); y += lh; line = ''; } line += `${t} `; }); x.fillText(line, X, y); return y + lh; };
/* A sheet bent around a slanted axis, folded slightly in thirds, with one corner lifted. */
function sheetGeo(w, h, seed, k = 1) {
  const r = rnd(seed), g = new THREE.PlaneGeometry(w, h, 14, 21), p = g.attributes.position, uv = g.attributes.uv, th = (r() - 0.5) * 1.6, c = Math.cos(th), s = Math.sin(th);
  const R = w * (0.75 + r() * 1.3) / k * (r() < 0.5 ? -1 : 1), lift = (0.2 + r() * 0.5) * w * k, cx = r() < 0.5 ? -1 : 1, cy = r() < 0.5 ? -1 : 1, fold = (r() - 0.5) * 0.22 * k;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Y = p.getY(i), a = X * c + Y * s, b = -X * s + Y * c, A = a / R; // roll, so the sheet keeps its length
    const n = Math.max(0, (X / w) * cx + (Y / h) * cy - 0.55), v = Y / h, t = Math.abs(((v + 0.5) * 3 % 2) - 1);
    const ra = Math.sin(A) * R; p.setXYZ(i, ra * c - b * s, ra * s + b * c, (1 - Math.cos(A)) * R + lift * n * n * 3 + fold * w * t);
  }
  uv.needsUpdate = true; g.computeVertexNormals(); return g;
}
const paperMat = (map, crease, seed, extra) => {
  const n = crease.clone(); n.repeat.set(0.55, 0.75); n.offset.set((seed * 0.37) % 1, (seed * 0.61) % 1); n.needsUpdate = true;
  return weathered(new THREE.MeshStandardMaterial({ map, normalMap: n, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.82, side: THREE.DoubleSide, ...extra }), 1);
};

/* ---------- start: a phone on a stool in shallow water, one lamp lit ---------- */
export function Start() {
  return <Near z={0}><Model name="wooden_stool_01" s={8} position={[0, -3.72, 0]} rotation={[0, 0.4, 0]} />
    <Phone plug position={[0, -0.04, 0]} rotation={[-1.5, 0, 0.18]} scale={0.52} /><Lantern position={[1.02, -0.25, -0.62]} s={2.9} turn={0.9} /></Near>;
}

/* BriefReady: eight lanterns for eight providers, each on its own stool around the laptop. One dies down, the next takes over. */
function Brief({ z }) {
  const N = 8, step = 2.4, w = waterAt(z), level = useRef(new Array(N).fill(0));
  const at = useMemo(() => { const r = rnd(5); return Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2 + 0.39 + (r() - 0.5) * 0.22, k = 2.85 + (r() - 0.5) * 0.3; return { x: Math.sin(a) * k, z: Math.cos(a) * k, up: 0.32 + r() * 0.5, t: r() * 6 }; }); }, []);
  useFrame(({ clock }, d) => { const a = Math.floor(clock.elapsedTime / step) % N; level.current.forEach((l, i, all) => { all[i] = THREE.MathUtils.damp(l, i === a ? 1 : 0, 3.2, d); }); });
  return <>{at.map((q, i) => <group key={i} position={[q.x, w + q.up, q.z]} rotation={[0, q.t, 0]}><Model name="wooden_stool_01" s={3.3} position={[0, -0.418 * 3.3, 0]} /><Lantern s={3.3} turn={q.t} lit={() => 0.28 + level.current[i] * 1.1} /></group>)}
    <Model name="wooden_crate_01" s={4.4} position={[0, w - 0.25, -0.2]} rotation={[0, -0.3, 0]} />
    <Laptop screen="brief" s={4.3} position={[0, w - 0.25 + 0.337 * 4.4, -0.2]} rotation={[0, -0.42, 0]} /></>;
}

/* Perform360: a circle of empty chairs around one. Nobody can see who sat where. */
function Perform({ z }) {
  const N = 11, w = waterAt(z);
  // Chairs left as people leave them: uneven gaps, some turned away, one knocked over.
  const seats = useMemo(() => { const r = rnd(77); return Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2 + 0.2 + (r() - 0.5) * 0.2, k = 4.95 + (r() - 0.5) * 0.7, down = i === 7; return { x: Math.sin(a) * k, z: Math.cos(a) * k, y: w - 0.32 - r() * 0.12, turn: a + Math.PI + (r() - 0.5) * 0.7, tilt: [(r() - 0.5) * 0.05, (r() - 0.5) * 0.05], down }; }); }, [w]);
  return <>{seats.map((q, i) => q.down
    ? <Bob key={i} amp={0.03} position={[q.x, w + 0.42, q.z]} rotation={[0, q.turn + 0.5, 0]}><Model name="painted_wooden_chair_01" s={3.5} position={[0, 0, 1.4]} rotation={[-Math.PI / 2 - 0.12, 0.16, 0]} /></Bob>
    : <Nudge key={i} wet r={1.0} offset={[0, 1.9, 0]} amt={0.035} position={[q.x, q.y, q.z]} rotation={[q.tilt[0], q.turn, q.tilt[1]]}><Model name="painted_wooden_chair_01" s={3.5} /></Nudge>)}
    <group position={[0, w - 0.3, 0]} rotation={[0, -0.6, 0]}><Model name="SchoolChair_01" s={3.4} /><Lantern s={3.6} position={[0, 0.502 * 3.4, 0.05]} /></group></>;
}

/* WinOps AI: a library standing in the water. The cursor draws out the volumes nearest to it; as you arrive one works loose and falls. */
const BOARDS = [[0.39, 0.92], [0.67, 0.97], [0.96, 1.0], [1.28, 1.08], [1.66, 1.1]], FLOATS = 7;
const WHITE = new THREE.Color('#fff'), TINTS = ['#ffffff', '#c8b49a', '#8fa79a', '#9aa6c4', '#c49a92', '#e6dcc8'].map((c) => new THREE.Color(c).multiplyScalar(1.9));
function Library({ z }) {
  const set = useModel('book_encyclopedia_set_01'), root = useRef(), inst = useRef([]), fall = useRef({ t: -1, wait: 0 }), water = 0.5 / 2.8;
  // Each volume's geometry, moved so its foot is at the origin and its spine faces out.
  const vols = useMemo(() => { set.updateMatrixWorld(true); const inv = set.matrixWorld.clone().invert(); return set.children.map((c) => {
    const box = new THREE.Box3().setFromObject(c).applyMatrix4(inv), parts = [], mid = new THREE.Matrix4().makeTranslation(-(box.min.x + box.max.x) / 2, -box.min.y, -box.max.z);
    c.traverse((m) => { if (m.isMesh) parts.push({ g: m.geometry, mat: weathered(m.material), m: mid.clone().multiply(inv).multiply(m.matrixWorld), cover: /cover/.test(m.material.name) }); });
    return { parts, w: box.max.x - box.min.x, h: box.max.y - box.min.y };
  }); }, [set]);
  const books = useMemo(() => { const r = rnd(19), out = [];
    BOARDS.forEach(([y, k], b) => { const end = [0.58, 0.22, 0.5, -0.05, 0.38][b]; let x = -0.592, v = Math.floor(r() * 20);
      while (x < end) { const q = vols[v % vols.length], W = q.w * k; if (x + W > end) break; out.push({ v: v % vols.length, k: k * (0.97 + r() * 0.03), x: x + W / 2, y, z: 0.215 - r() * 0.035, lean: 0, pull: 0, b }); x += W + 0.0015; v += r() < 0.8 ? 1 : 3; }
      // The last one or two lean on their neighbours where the row stops short.
      if (end < 0.55) { const l = out[out.length - 1]; l.lean = 0.2; l.x += 0.028; } });
    const loose = out.filter((q) => q.b === 2 && q.x < -0.28 && q.x > -0.45)[0]; if (loose) loose.loose = true;
    for (let i = 0; i < FLOATS; i++) out.push({ v: Math.floor(r() * 20), k: 1, float: true, x: -0.85 - r() * 1.75, z: -0.7 + (i / FLOATS) * 1.9 + r() * 0.2, turn: r() * 6.28, seed: r() * 9, pull: 0 });
    out.forEach((q) => { q.tint = TINTS[Math.floor(r() * TINTS.length)]; }); return out; }, [vols]);
  const byVol = useMemo(() => vols.map((_, v) => books.filter((q) => q.v === v)), [vols, books]);
  useEffect(() => { inst.current.forEach((m) => m && byVol[m.userData.v].forEach((q, i) => m.setColorAt(i, m.userData.cover ? q.tint : WHITE))); }, [byVol]);
  const T = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(), o: new THREE.Vector3(), d: new THREE.Vector3(), hit: new THREE.Vector3() }), []);
  useFrame(({ clock, camera }, dt) => {
    const d = Math.min(dt, 0.05), t = clock.elapsedTime, away = camera.position.z - z, F = fall.current; let near = false;
    if (away > 26 || away < -4) { F.t = -1; F.wait = 0; } else if (F.t >= 0) F.t += d; else if (away < 14 && (F.wait += d) > 1.6) F.t = 0;
    if (pointer.on && away < 22) { T.o.copy(pointer.ray.ray.origin); root.current.worldToLocal(T.o); T.d.copy(pointer.ray.ray.origin).add(pointer.ray.ray.direction); root.current.worldToLocal(T.d).sub(T.o); const k = (0.2 - T.o.z) / T.d.z; T.hit.copy(T.d).multiplyScalar(k).add(T.o); near = k > 0 && Math.abs(T.hit.x) < 0.75 && T.hit.y > 0.3 && T.hit.y < 2.1; }
    books.forEach((q) => {
      if (q.float) { const u = t * 0.35 + q.seed; T.p.set(q.x + Math.sin(u) * 0.05, water - 0.012 + Math.sin(t * 0.9 + q.seed) * 0.006, q.z + Math.cos(u * 0.8) * 0.05); T.e.set(Math.sin(t * 0.8 + q.seed) * 0.04, q.turn + u * 0.12, Math.PI / 2 + Math.sin(t + q.seed) * 0.03, 'YXZ'); q.s = 1; }
      else {
        const v = vols[q.v], dy = T.hit.y - q.y - v.h * 0.5; const want = near ? 0.13 * Math.exp(-((T.hit.x - q.x) ** 2) * 260) * (Math.abs(dy) < 0.16 ? 1 : 0) : 0;
        q.pull = THREE.MathUtils.damp(q.pull, want, want > q.pull ? 9 : 3, d); T.p.set(q.x, q.y, q.z + q.pull); T.e.set(q.pull * 0.9, 0, q.lean, 'YXZ');
        if (q.loose && F.t >= 0) {
          const out = Math.min(1, F.t / 1.5), e = out * out * (3 - 2 * out), a = Math.max(0, F.t - 1.45), drop = 0.5 * 12 * a * a, floor = q.y - water + 0.02, landed = drop >= floor, u = Math.min(1, Math.sqrt(drop / floor) || 0);
          T.p.set(q.x - u * 0.05, landed ? water - 0.012 + Math.exp(-(a - Math.sqrt(floor / 6)) * 2.2) * Math.sin((a - Math.sqrt(floor / 6)) * 7) * -0.05 : q.y - drop, q.z + e * 0.17 + u * 0.24); T.e.set(u * 0.5 * (landed ? Math.exp(-(a - 0.5) * 2) : 1), u * 0.7, q.lean + (u * Math.PI) / 2, 'YXZ');
          if (landed && !F.hit) { F.hit = true; T.s.copy(T.p); root.current.localToWorld(T.s); ripple(T.s.x, T.s.z, 2.2); }
        } else if (q.loose) F.hit = false;
      }
      (q.m ??= new THREE.Matrix4()).compose(T.p, T.q.setFromEuler(T.e), T.s.setScalar(q.k));
    });
    inst.current.forEach((m) => { if (!m) return; byVol[m.userData.v].forEach((q, i) => m.setMatrixAt(i, T.m.multiplyMatrices(q.m, m.userData.local))); m.instanceMatrix.needsUpdate = true; });
  });
  let n = 0;
  return <group ref={root} position={[1.6, waterAt(z) - 0.5, -1.0]} rotation={[0, -0.3, 0]} scale={2.8}><Model name="wooden_bookshelf_worn" />
    {vols.map((q, v) => byVol[v].length > 0 && q.parts.map((p, j) => { const i = n++; return <instancedMesh key={`${v}-${j}`} ref={(m) => { inst.current[i] = m; if (m) m.userData = { v, local: p.m, cover: p.cover }; }} args={[p.g, p.mat, byVol[v].length]} castShadow receiveShadow frustumCulled={false} />; }))}</group>;
}
function WinOps({ z }) {
  const w = waterAt(z), a = -0.3;
  return <><Library z={z} /><group position={[1.6, w - 0.5 + 2.06 * 2.8, -1.0]} rotation={[0, a, 0]}><Lantern s={3.4} position={[-1.05, 0, 0.1]} /></group></>;
}

/* MacFileBridge: a real pier between a laptop and a phone, with parcels crossing it. */
function Bridge({ z }) {
  const w = waterAt(z), deck = w + 2.72, refs = useRef([]);
  useFrame(({ clock }) => refs.current.forEach((b, i) => { if (!b) return; const t = (clock.elapsedTime * 0.045 + i / 4) % 1; b.position.set(0.55 + Math.sin(i * 4) * 0.25, deck, 1.6 - t * 10); const e = Math.min(1, t * 14, (1 - t) * 14); b.scale.setScalar(Math.max(0.001, e)); }));
  return <><Model name="modular_wooden_pier" s={1.03} position={[0.3, w, 0]} />
    <Laptop screen="mac" s={3.5} position={[0.35, deck, 3]} rotation={[0, -0.38, 0]} /><Lantern s={3.3} position={[-0.95, deck, 1.5]} />
    {[0, 1, 2, 3].map((i) => <group key={i} ref={(b) => { refs.current[i] = b; }}><Model name="cardboard_box_01" s={2.3} rotation={[0, i * 1.3, 0]} /></group>)}
    <Phone done position={[0.6, deck + 1.2, -9]} rotation={[-0.12, -0.3, 0]} scale={0.5} /></>;
}

/* CloudNet ICES: a printed phishing email under a magnifying glass. The QR pattern is random and leads nowhere. */
function Mail({ z }) {
  const w = waterAt(z), glass = useRef();
  const { stock, crease } = usePaper();
  const [page, geo] = useMemo(() => [paperMat(printed(1140, 1620, stock, 6, (x, W, H, q) => {
    x.scale(1.5, 1.5); x.fillStyle = '#24272c'; x.font = `700 15px ${SANS}`; x.fillText('Inbox  (1)', 64, 58); x.font = `400 13px ${SANS}`; x.textAlign = 'right'; x.fillText('Page 1 of 1', 696, 58); x.textAlign = 'left';
    x.fillRect(64, 70, 632, 2); x.font = `700 36px ${SANS}`; x.fillText('Your mailbox is locked', 64, 126);
    x.font = `400 15px ${SANS}`; [['From:', 'IT Support'], ['To:', 'All staff'], ['Subject:', 'Action required today']].forEach(([a, b], i) => { x.font = `700 15px ${SANS}`; x.fillText(a, 64, 164 + i * 22); x.font = `400 15px ${SANS}`; x.fillText(b, 140, 164 + i * 22); });
    x.fillRect(64, 222, 632, 1); x.font = `400 19px ${SERIF}`;
    wrapText(x, 'We noticed a problem with your account. Scan the code below within 24 hours to keep your messages. If you do nothing, access will end tonight.', 64, 262, 620, 28);
    const r = rnd(42), n = 25, c = 15, ox = 192, oy = 380; const eye = (a, b) => a >= 0 && b >= 0 && a < 7 && b < 7 ? (a === 0 || b === 0 || a === 6 || b === 6 || (a > 1 && b > 1 && a < 5 && b < 5) ? 1 : 0) : -1;
    x.fillStyle = '#1b1c1f'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const e = [eye(i, j), eye(i - 18, j), eye(i, j - 18)].find((v) => v >= 0); if (e === 1 || (e === undefined && r() > 0.52)) x.fillRect(ox + i * c, oy + j * c, c + 0.4, c + 0.4); }
    x.font = `400 17px ${SERIF}`; wrapText(x, 'This message was sent automatically. Please do not reply. If the code does not open, move closer and try again.', 64, 830, 620, 25);
    x.font = `400 12px ${SANS}`; x.fillStyle = '#6b6a66'; x.fillText('Printed for review', 64, 1030);
    // Red pen, twice round, pressing harder on the way down.
    x.strokeStyle = 'rgba(176,32,22,.82)'; x.lineCap = 'round'; let px, py; for (let i = 0; i <= 260; i++) { const a = i / 260 * 11.6 - 0.9, k = 1 + 0.035 * Math.sin(a * 0.52) + 0.012 * Math.sin(a * 3.1), X = 380 + Math.cos(a) * 262 * k, Y = 568 + Math.sin(a) * 236 * k; if (i) { x.lineWidth = 3.4 + 1.6 * Math.sin(a + 0.6) + q() * 0.5; x.beginPath(); x.moveTo(px, py); x.lineTo(X, Y); x.stroke(); } px = X; py = Y; }
    x.setTransform(1, 0, 0, 1, 0, 0);
  }), crease, 3), (() => { const g = new THREE.PlaneGeometry(2.85, 4.05, 16, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i) / 1.42, Y = p.getY(i) / 2.02, d = Math.max(0, -Y); p.setZ(i, 0.02 + 0.10 * d * d + 0.22 * Math.max(0, X - Y - 1.25) ** 2 + 0.02 * Math.sin(Y * 5 + X)); } g.computeVertexNormals(); return g; })()], [stock, crease]);
  // The glass follows the cursor across the page, and what you see in it is the page, enlarged.
  const sheet = useRef(), lens = useRef(), lensMat = useMemo(() => { const m = page.clone(); m.userData = {}; m.normalMap = null; m.roughness = 0.35; m.onBeforeCompile = (p) => { p.fragmentShader = p.fragmentShader.replace('#include <map_fragment>', 'if(vMapUv.x<0.||vMapUv.x>1.||vMapUv.y<0.||vMapUv.y>1.)discard;\n#include <map_fragment>\nfloat e=length(vN);diffuseColor.rgb*=mix(1.08,.55,smoothstep(.8,1.,e));').replace('#include <common>', '#include <common>\nvarying vec2 vN;'); p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vN;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvN=position.xy/${(0.060 * 12).toFixed(3)};`); }; m.customProgramCacheKey = () => 'lens'; return m; }, [page]);
  const lensGeo = useMemo(() => new THREE.CircleGeometry(0.060 * 12, 48), []), V = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), at: new THREE.Vector2(0.7, 0) }), []);
  useFrame(({ clock, camera }, dt) => {
    const t = clock.elapsedTime * 0.5, d = Math.min(dt, 0.05); let x = 0.75 + Math.sin(t) * 0.5, y = -0.1 + Math.cos(t * 1.3) * 0.35;
    if (pointer.on) { V.a.copy(pointer.ray.ray.origin); V.b.copy(V.a).add(pointer.ray.ray.direction); sheet.current.worldToLocal(V.a); sheet.current.worldToLocal(V.b).sub(V.a); const k = -V.a.z / V.b.z, X0 = V.a.x + V.b.x * k, Y0 = V.a.y + V.b.y * k; if (k > 0 && Math.abs(X0) < 1.9 && Math.abs(Y0) < 2.4) { x = THREE.MathUtils.clamp(X0, -1.2, 1.3); y = THREE.MathUtils.clamp(Y0, -1.5, 1.6); } }
    V.at.x = THREE.MathUtils.damp(V.at.x, x, 5, d); V.at.y = THREE.MathUtils.damp(V.at.y, y, 5, d);
    // Hold the lens over that spot, then find what lies behind it from where the camera stands.
    sheet.current.localToWorld(V.a.set(V.at.x, V.at.y, 0.75)); glass.current.parent.worldToLocal(V.a); const c = Math.cos(-0.45), n = Math.sin(-0.45), L = 0.2055 * 12; glass.current.position.set(V.a.x + n * L, V.a.y - c * L, V.a.z);
    glass.current.updateWorldMatrix(true, true); V.a.copy(camera.position); lens.current.getWorldPosition(V.b); sheet.current.worldToLocal(V.a); sheet.current.worldToLocal(V.b).sub(V.a); const k = -V.a.z / V.b.z, cx = V.a.x + V.b.x * k, cy = V.a.y + V.b.y * k, p = lensGeo.attributes.position, uv = lensGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const X1 = p.getX(i) / 1.9, Y1 = p.getY(i) / 1.9; uv.setXY(i, (cx + X1 * c - Y1 * n) / 2.85 + 0.5, (cy + X1 * n + Y1 * c) / 4.05 + 0.5); } uv.needsUpdate = true;
  });
  return <><Model name="wooden_crate_01" s={5.6} position={[0, w - 0.35, -0.2]} rotation={[0, 0.12, 0]} />
    <group position={[0, w + 4.05, 0]} rotation={[Math.PI / 2 - 0.1, 0, 0]}><Model name="clipboard" s={15} /><mesh ref={sheet} castShadow receiveShadow geometry={geo} material={page} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0.25]} /></group>
    <group ref={glass} rotation={[0, 0, -0.45]}><Model name="magnifying_glass_01" s={12} /><mesh ref={lens} geometry={lensGeo} material={lensMat} position={[0, 0.2055 * 12, 0]} /></group>
    <Lantern s={3.6} position={[-1.85, w - 0.35 + 0.337 * 5.6, 0.45]} /></>;
}

/* Job Hunter: listings blowing past a clock. Only the fresh ones are lit. */
function Jobs({ z }) {
  const w = waterAt(z), hands = useRef([]), papers = useRef();
  const { stock, crease } = usePaper();
  const [geos, mats] = useMemo(() => {
    const jobs = [['Backend engineer', 'Python, PostgreSQL, Redis'], ['Mobile developer', 'Flutter or React Native'], ['Full-stack engineer', 'React, Node, AWS'], ['AI engineer', 'Retrieval, evaluation, guardrails'], ['Platform engineer', 'Docker, CI, monitoring'], ['Frontend developer', 'React, accessibility']];
    const body = ['You will own services from design to production, and be on call for what you ship.', 'We are a small team. We review each other’s work every day and release twice a week.', 'You have built something people rely on and can explain the trade-offs you made.', 'Remote within four hours of our office. Interviews take two weeks from start to finish.', 'Tell us about a hard bug, how you found it, and what you changed so it stayed fixed.'];
    const page = (i) => printed(512, 724, stock, 20 + i, (x) => {
      const F = i % 2 ? SERIF : SANS; x.fillStyle = '#23252a'; x.textAlign = 'left';
      if (i % 3 === 2) { // classifieds: two narrow columns
        x.font = `700 40px ${SERIF}`; x.fillText('Situations vacant', 40, 72); x.fillRect(40, 88, 432, 3);
        [40, 266].forEach((X, c) => { let y = 122; for (let k = 0; k < 4; k++) { const j = jobs[(i + k + c * 3) % 6]; x.font = `700 17px ${SERIF}`; y = wrapText(x, j[0], X, y, 200, 20); x.font = `400 13px ${SERIF}`; y = wrapText(x, `${j[1]}. ${body[(k + c + i) % 5]}`, X, y, 204, 17) + 14; x.fillRect(X, y - 14, 204, 1); y += 8; } });
        return;
      }
      x.font = `700 34px ${F}`; x.fillText(jobs[i % 6][0], 44, 82); x.font = `400 17px ${F}`; x.fillText(jobs[i % 6][1], 44, 112); x.fillRect(44, 130, 424, 1.5);
      let y = 166; ['The work', 'About you', 'How we hire'].forEach((t, k) => { x.font = `700 17px ${F}`; x.fillText(t, 44, y); y += 25; x.font = `400 15px ${F}`; y = wrapText(x, `${body[(i + k) % 5]} ${body[(i + k + 2) % 5]}`, 44, y, 420, 21) + 18; });
      x.font = `400 13px ${F}`; x.fillText(`Posted ${2 + i * 5} hours ago`, 44, 676);
    });
    const maps = Array.from({ length: 6 }, (_, i) => page(i));
    return [Array.from({ length: 7 }, (_, i) => sheetGeo(0.82, 1.16, 31 + i * 7)), [maps.map((m, i) => paperMat(m, crease, i, { color: '#d2cfc8' })), maps.map((m, i) => paperMat(m, crease, i, { emissive: '#ffe2c0', emissiveMap: m, emissiveIntensity: 0.3 }))]];
  }, [stock, crease]);
  const items = useMemo(() => { const r = rnd(11); return Array.from({ length: 46 }, (_, i) => { const a = r() * 6.28, k = 2.7 + r() * 2.3; return { p: [Math.cos(a) * k, 1.0 + Math.abs(Math.sin(a)) * k * 0.7, (r() - 0.5) * 7], r: [r() * 1.6 - 0.8, r() * 2 - 1, r() * 1.6 - 0.8], f: i % 6 === 0 }; }); }, []);
  // The alarm goes off as you arrive, and again whenever it's touched. The gust takes the papers.
  const clock1 = useRef(), alarm = useMemo(() => ({ t: 9, armed: true }), []), ring = () => { if (alarm.t < 2.2) return; alarm.t = 0; bells(); };
  useTouch(clock1, 1.5, [0, 1.5, 0], ring);
  const V = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3() }), []);
  const tweak = (o) => o.traverse((n) => { if (/houd_hand|minute_hand|second_hand/.test(n.name)) hands.current.push(n); });
  useFrame(({ clock, camera }, dt) => { const t = clock.elapsedTime; hands.current.forEach((h) => { h.rotation.z = -t * (/second/.test(h.name) ? 1.05 : /minute/.test(h.name) ? 0.35 : 0.03); });
    const d = Math.min(dt, 0.033), away = camera.position.z - z; alarm.t += d; if (away > 30 || away < 0) alarm.armed = true; else if (away < 13.5 && alarm.armed) { alarm.armed = false; ring(); }
    const shake = alarm.t < 1.3 ? 1 : 0; clock1.current.rotation.z = shake * Math.sin(t * 95) * 0.018; clock1.current.position.x = 0.3 + shake * Math.sin(t * 71) * 0.012;
    papers.current.children.forEach((c, i) => { const q = items[i]; q.o ??= new THREE.Vector3(); q.v ??= new THREE.Vector3();
      c.getWorldPosition(V.a);
      if (pointer.on) { pointer.ray.ray.closestPointToPoint(V.a, V.b); V.b.subVectors(V.a, V.b); const l = V.b.length(); if (l < 1.3) q.v.addScaledVector(V.b, ((1.3 - l) * 16 * d) / Math.max(l, 0.2)); }
      if (shake) q.v.addScaledVector(V.b.set(q.p[0], q.p[1], 0).normalize(), 2.6 * d);
      q.v.addScaledVector(q.o, -2.2 * d).multiplyScalar(Math.exp(-1.7 * d)); q.o.addScaledVector(q.v, d);
      c.position.set(q.p[0] + Math.sin(t * 0.4 + i) * 0.25, q.p[1] + Math.sin(t * 0.6 + i * 2) * 0.2, q.p[2]).add(q.o); c.rotation.set(q.r[0] + Math.sin(t * 0.5 + i) * 0.25 + q.o.y * 0.7, q.r[1] + Math.cos(t * 0.35 + i) * 0.3 + q.o.x * 0.5, q.r[2] + q.o.x * 0.4); }); });
  return <><Model name="wooden_crate_01" s={5} position={[0.3, w - 0.3, 0]} rotation={[0, -0.15, 0]} />
    <group ref={clock1} position={[0.3, w - 0.3 + 0.335 * 5, 0]} rotation={[0, -0.3, 0]}><Model name="alarm_clock_01" s={19} tweak={tweak} /></group><Lantern s={3.4} position={[-1.35, w - 0.3 + 0.337 * 5, 0.45]} />
    <group ref={papers}>{items.map((q, i) => <mesh key={i} castShadow receiveShadow geometry={geos[i % 7]} material={mats[q.f ? 1 : 0][i % 6]} />)}</group></>;
}

/* Rapidor: the line is down. Orders bob on one side, then drift across when the signal returns. */
function Parcel({ i, w }) {
  const ref = useRef(), h = useTouch(ref, 0.75, [0, 0.4, 0], () => rippleAt(ref.current, 1.3));
  useFrame(({ clock }) => { const c = (clock.elapsedTime * 0.05) % 1, k = Math.min(1, Math.max(0, (c - 0.3 - i * 0.05) * 2.6)), e = k * k * (3 - 2 * k), f = c > 0.97 ? (1 - c) * 33 : Math.min(1, c * 20), t = clock.elapsedTime + i * 2;
    ref.current.position.set((i % 2 - 0.5) * 1.5 - 0.5 + Math.sin(t * 0.3) * 0.1, w - 0.3 + Math.sin(t * 0.9) * 0.05 - h.v * 0.28, 2.2 - Math.floor(i / 2) * 1.3 - e * 3.1); ref.current.rotation.set(Math.sin(t * 0.8) * 0.05 + h.v * 0.12, i * 1.9 + e * 0.9, Math.cos(t * 0.7) * 0.06); ref.current.scale.setScalar(Math.max(0.001, f)); });
  return <group ref={ref}><Model name="cardboard_box_01" s={2.1} /></group>;
}
function Offline({ z }) {
  const w = waterAt(z), lamp = useRef(), pile = (j, i) => ({ s: 3.7, position: [[0, 0.16, -0.1][i], w - 0.2 + i * 0.337 * 3.7, [4.3, -4.3][j] + [0, -0.08, 0.1][i]], rotation: [0, j * 0.4 + [0.05, 0.14, -0.13][i], 0] });
  useFrame(({ clock }) => { const c = (clock.elapsedTime * 0.05) % 1; lamp.current.visible = c > 0.28 ? true : Math.sin(clock.elapsedTime * 9) > 0.6; });
  return <>{[0, 1].map((j) => [0, 1, 2].map((i) => (i === 2 && j === 0 ? <Trunk key="top" {...pile(j, i)} /> : <Model key={`${j}${i}`} name="wooden_crate_01" {...pile(j, i)} />)))}
    <Lantern s={3.5} position={[-0.75, w - 0.2 + 3 * 0.337 * 3.7, -4.1]} />
    {[0, 1, 2, 3].map((i) => <Parcel key={i} i={i} w={w} />)}
    <Nudge wet r={1.1} offset={[0, 1.8, 0]} amt={0.09} position={[2.4, w + 0.1, -0.6]}><Bob amp={0.14}><Model name="ocean_buoy" s={1.5} /><mesh ref={lamp} position={[0, 2.95, 0]}><sphereGeometry args={[0.15, 16, 12]} /><meshBasicMaterial color={[4, 0.7, 0.3]} toneMapped={false} /></mesh></Bob></Nudge></>;
}
const PROJECTS = [Brief, Perform, WinOps, Bridge, Mail, Jobs, Offline];

/* The wheel turns on its own axle, slowly; a touch sends it round. */
const AXLE = new THREE.Vector3(1, 0.0621, 0.0252).normalize(), HUB = new THREE.Vector3(-0.0196, 0.6649, 0.2494);
function Wheel() {
  const ref = useRef(), it = useMemo(() => ({ a: 0, v: 0.5 }), []), w = waterAt(WHEEL_Z), M = useMemo(() => new THREE.Vector3(), []), Q = useMemo(() => new THREE.Quaternion(), []);
  const h = useTouch(ref, 2.4, [0, 0.55, 0.05]);
  const tweak = (o) => o.traverse((m) => { if (/^turning/.test(m.name) && !it.m) it.m = null; if (/^turning/.test(m.name)) { it.m = m; it.p = m.position.clone(); it.q = m.quaternion.clone(); } });
  useFrame((_, dt) => { const d = Math.min(dt, 0.05); it.v = THREE.MathUtils.damp(it.v, h.hit ? 7 : 0.5, h.hit ? 1.8 : 0.5, d); it.a += it.v * d; if (!it.m) return; Q.setFromAxisAngle(AXLE, it.a); it.m.position.copy(M.copy(it.p).sub(HUB).applyQuaternion(Q).add(HUB)); it.m.quaternion.copy(Q).multiply(it.q); });
  return <><group ref={ref} position={[0, w - 0.2, 0]} rotation={[0, -0.7, 0]} scale={6}><Model name="spinning_wheel_01" tweak={tweak} /></group>
    <Model name="wooden_stool_01" s={3.4} position={[-1.7, w - 0.9, 1.3]} /><Lantern s={3.6} position={[-1.7, w - 0.9 + 0.418 * 3.4, 1.3]} /></>;
}

/* Skills: six finer tubes run together, then around a spinning wheel. */
const FIB = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + 0.5; return [Math.cos(a) * 3.5, Math.sin(a) * 2.3 + 0.3]; });
function Fibres({ active, tags }) {
  const geos = useMemo(() => FIB.map(([x, y]) => strand(FIBRE.z, FIBRE.half, x, y, 0.075, 1.2)), []);
  const mats = useMemo(() => FIB.map(() => coolantMaterial()), []), v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }, d) => {
    mats.forEach((m, i) => { m.userData.uLevel.value = THREE.MathUtils.damp(m.userData.uLevel.value, active === i ? 1.9 : 0.4, 6, d); });
    tags.current.forEach((el, i) => { if (!el) return; pathAt(FIBRE.z, v); v.x += FIB[i][0]; v.y += FIB[i][1]; v.project(camera); el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px)`; el.firstChild.style.transform = ((v.x + 1) / 2) * size.width > size.width - 130 ? 'translateX(calc(-100% - 8px))' : ''; });
  });
  return geos.map((g, i) => <mesh key={i} geometry={g} material={mats[i]} renderOrder={2} />);
}

/* A single closed book lying on something. */
function Book({ v, turn = 0, y = 0, ...props }) {
  const set = useModel('book_encyclopedia_set_01');
  const o = useMemo(() => { const c = set.children[v].clone(true), g = new THREE.Group(), b = new THREE.Box3().setFromObject(c), m = b.getCenter(new THREE.Vector3()); c.position.sub(m); g.add(c); c.traverse((n) => { if (n.isMesh) { weathered(n.material); n.castShadow = n.receiveShadow = true; } }); g.rotation.set(0, turn, Math.PI / 2, 'YXZ'); g.position.y = (b.max.x - b.min.x) / 2; const out = new THREE.Group(); out.add(g); return out; }, [set, v, turn]);
  return <group {...props}><group position={[0, y, 0]} scale={3.4}><primitive object={o} /></group></group>;
}
/* Education: a classroom in the water. Two desks, one turn of the tube around each, and the blackboard ahead. */
function School() {
  const w = waterAt(EDU_Z), D = 3.4, top = 0.882 * D;
  const chalk = useMemo(() => canvasTexture(1024, 1400, (x, W, H) => {
    const r = rnd(8); x.fillStyle = '#1f2b27'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(210,225,215,${0.012 + r() * 0.03})`; x.lineWidth = 20 + r() * 60; x.beginPath(); const a = r() * W, b = r() * H; x.moveTo(a, b); x.quadraticCurveTo(a + 150, b - 60 + r() * 120, a + 300 * (r() - 0.2), b + 120 * (r() - 0.5)); x.stroke(); }
    // Chalk: the same line drawn several times, slightly off, with grains missing.
    const line = (pts, w0 = 5) => { for (let k = 0; k < 4; k++) { x.strokeStyle = `rgba(240,240,228,${0.3 + r() * 0.2})`; x.lineWidth = w0 * (0.4 + r() * 0.5); x.setLineDash([12 + r() * 30, 1 + r() * 2]); x.beginPath(); pts.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a + (r() - 0.5) * 4, b + (r() - 0.5) * 4)); x.stroke(); } x.setLineDash([]); };
    const box = (a, b, c, d) => line([[a, b], [a + c, b + 3], [a + c - 2, b + d], [a + 2, b + d - 3], [a, b]]);
    const word = (t, a, b, z = 58) => { x.font = `400 ${z}px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive`; for (let k = 0; k < 2; k++) { x.fillStyle = 'rgba(240,240,228,.5)'; x.fillText(t, a + r() * 2, b + r() * 2); } };
    word('One request', 120, 190, 92); line([[120, 222], [600, 214]], 6);
    box(110, 330, 170, 290); word('phone', 118, 690); box(430, 380, 230, 190); word('server', 452, 640); box(790, 360, 130, 230); word('data', 790, 660);
    line([[285, 470], [425, 472]]); line([[400, 455], [426, 472], [400, 490]]); line([[665, 472], [785, 474]]); line([[760, 456], [786, 474], [760, 492]]);
    word('2019 – 2022', 130, 900, 76); word('2022 – 2024', 130, 1020, 76); line([[130, 1052], [560, 1046]], 5);
    x.globalCompositeOperation = 'destination-out'; x.globalCompositeOperation = 'source-over'; for (let i = 0; i < 9000; i++) { x.fillStyle = 'rgba(31,43,39,.55)'; x.fillRect(r() * W, r() * H, 2, 2); }
  }), []);
  const board = (o) => o.traverse((m) => { if (!m.isMesh || !/_board$/.test(m.material.name)) return; const g = m.geometry.clone(), p = g.attributes.position; g.computeBoundingBox(); const b = g.boundingBox, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - b.min.x) / (b.max.x - b.min.x); uv[i * 2 + 1] = (p.getY(i) - b.min.y) / (b.max.y - b.min.y); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); m.geometry = g; m.material = new THREE.MeshStandardMaterial({ map: chalk, roughness: 0.92 }); });
  return <>{[[4.2, -0.16, 0.34, 0.45], [-4.6, 0.1, -0.28, -0.35]].map(([p, turn, chair, off], i) => <group key={p} position={[0.3, w - 0.2, p]} rotation={[0, turn, 0]}>
    <Model name="SchoolDesk_01" s={D} rotation={[0, Math.PI, 0]} />
    <Nudge wet r={1.1} offset={[0, 1.8, 0]} amt={0.03} position={[off, 0, 1.75]} rotation={[0, Math.PI + chair, 0]}><Model name="SchoolChair_01" s={D} /></Nudge>
    {i === 0 ? <><Lantern s={3.6} position={[0.72, top, -0.3]} /><Book v={3} turn={0.35} position={[-0.45, top, 0.05]} /><Book v={8} turn={0.75} y={0.13} position={[-0.42, top, 0.02]} /></>
      : <><Lantern s={3.6} position={[-0.7, top, -0.25]} /><Book v={12} turn={-0.3} position={[0.4, top, 0.1]} /></>}</group>)}
    <Model name="standing_chalkboard_01" s={3.6} tweak={board} position={[3.4, w - 0.2, -9.6]} rotation={[0, -0.34, 0]} /></>;
}

/* Where the power line hangs above a point. */
const sagAt = (z) => Math.max(0, Math.sin((((((-z - 322) % 16) + 16) % 16) / 16) * Math.PI) * 0.28);
/* Experience: the tube follows a power line, once around each pole. Each role hangs one more lamp. */
function Line() {
  const wires = useMemo(() => [-0.9, 0.62].map((x) => { const pts = []; for (let z = -318; z >= -402; z -= 2) { const p = pathAt(z), sag = sagAt(z); pts.push(new THREE.Vector3(p.x + x * 1.7, p.y + 0.12 - sag, z)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.009, 5); }), []);
  return <>{wires.map((g, i) => <mesh key={i} geometry={g} material={body} />)}
    {POLE_Z.map((z) => { const i = KNOT_Z.indexOf(z); return <Near key={z} z={z}><Model name="modular_electricity_poles" s={1.35} position={[0.28, -7.55, -0.1]} rotation={[0, Math.PI / 2, 0]} />
      {i >= 0 && Array.from({ length: i + 1 }, (_, k) => { const at = z + [0.5, 1.9, -1.1][k], p = pathAt(at), c = pathAt(z); return <Lantern key={k} s={3.6} hang={[0.55, 0.95, 0.3][k]} turn={k * 1.3} position={[p.x - c.x - 1.53, p.y - c.y + 0.12 - sagAt(at), at - z]} />; })}</Near>; })}</>;
}

export function Scenes({ activeSkill, tags }) {
  return <>{PROJECTS.map((S, i) => <Near key={i} z={PROJECT_Z[i]}><S z={PROJECT_Z[i]} /></Near>)}
    <Fibres active={activeSkill} tags={tags} />
    <Near z={WHEEL_Z}><Wheel /></Near>
    <Near z={EDU_Z}><School /></Near><Line /></>;
}

/* finish: same stool, other phone, morning */
export function Finish() {
  return <Near z={-END}><Model name="wooden_stool_01" s={8} position={[0, -5.0, -0.3]} rotation={[0, 1.1, 0]} />
    <Phone done plug position={[-0.2, -0.85, -0.1]} rotation={[-0.08, 0, Math.PI / 2]} scale={0.5} />
    <Model name="wooden_crate_01" s={4} position={[-1.5, waterAt(-END) - 0.45, -4.6]} rotation={[0, 0.5, 0]} /><Lantern s={3.8} position={[-2.1, waterAt(-END) - 0.45 + 0.337 * 4, -4.2]} />
    <Model name="modular_wooden_pier" s={1} position={[7, -4.3, -14]} rotation={[0, -0.35, 0]} /></Near>;
}
