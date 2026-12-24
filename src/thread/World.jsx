import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { EffectComposer, Bloom, ToneMapping, Noise, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { END, FIBRE, WATER_Y, pathAt, route, sampleRig, stationAt } from './path';
import { U, dustMaterial, rainMaterial, skyMaterial, coolantMaterial, waterShader } from './shaders';
import { opening, ringsOf, rnd, skin } from './kit';
import Smoke from './Smoke';
import Petals from './Petals';
import { findTouch, listen, makeLampLights } from './touch';
import { thunder } from './ambient';
import { Finish, Scenes, Start } from './Scenes';

const coolant = coolantMaterial({ gap: true });

/* ---------- the coolant tube: cut into lengths, so only the nearby ones are drawn ---------- */
const TUBE_R = 0.13;
const inFibres = (d) => Math.abs(d + FIBRE.z) < FIBRE.half;
/* Compression fitting, as on a water-cooled PC: chrome collars, a knurled black grip and a lit ring at each end. */
const chrome = new THREE.MeshStandardMaterial({ color: '#dfe4ec', roughness: 0.16, metalness: 1, envMapIntensity: 1.5 });
const grip = new THREE.MeshStandardMaterial({ color: '#3a3e47', roughness: 0.34, metalness: 1, flatShading: true, envMapIntensity: 1.4 });
const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 1.35, 3), toneMapped: false });
const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r * TUBE_R, y)), 40);
const FITTING = [
  [chrome, lathe([[1.0, -0.27], [1.2, -0.27], [1.27, -0.255], [1.27, -0.19], [1.2, -0.18], [1.2, -0.165], [1.38, -0.155], [1.38, -0.135], [1.2, -0.125], [1.2, 0.125], [1.38, 0.135], [1.38, 0.155], [1.2, 0.165], [1.2, 0.18], [1.27, 0.19], [1.27, 0.255], [1.2, 0.27], [1.0, 0.27]])],
  [grip, (() => {
    const g = new THREE.CylinderGeometry(1, 1, 0.23, 72, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z); if (l > 0.5) { const k = TUBE_R * (Math.round((Math.atan2(z, x) / (Math.PI * 2)) * 72) % 2 ? 1.36 : 1.45); p.setX(i, x * k); p.setZ(i, z * k); } }
    return g;
  })()],
  [led, lathe([[1.02, -0.292], [1.17, -0.292], [1.17, -0.268], [1.02, -0.268]])],
  [led, lathe([[1.02, 0.268], [1.17, 0.268], [1.17, 0.292], [1.02, 0.292]])],
];
function Tube() {
  const ref = useRef(), fit = useRef();
  const { parts, joints } = useMemo(() => {
    const rings = ringsOf(route, TUBE_R, { plug: true }), parts = [], joints = [], at = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
    for (let i = 60; i < rings.length - 40; i += 62) {
      const r = rings[i]; if (inFibres(r.d)) continue;
      q.setFromUnitVectors(up, rings[i + 1].p.clone().sub(rings[i - 1].p).normalize()); joints.push({ d: r.d, m: new THREE.Matrix4().compose(r.p, q, one) }); at.push(r.s);
    }
    [-1, 1].forEach((k) => { const d = -FIBRE.z + k * FIBRE.half, r = rings.find((x) => x.d >= d); q.setFromUnitVectors(up, new THREE.Vector3(0, 0, -1)); joints.push({ d: r.d, m: new THREE.Matrix4().compose(r.p, q, new THREE.Vector3(1.7, 1.5, 1.7)) }); at.push(r.s); });
    joints.sort((a, b) => a.d - b.d);
    // The fittings' lights shine into the coolant either side of them.
    rings.forEach((r) => { r.led = Math.exp(-Math.min(...at.map((s) => Math.abs(s - r.s))) / 0.8); });
    for (let i = 0; i < rings.length - 1; i += 150) {
      const cut = rings.slice(i, i + 151); let hi = -Infinity, lo = Infinity;
      cut.forEach((r) => { hi = Math.max(hi, r.p.z); lo = Math.min(lo, r.p.z); });
      parts.push({ geo: skin(cut), hi, lo });
    }
    return { parts, joints };
  }, []);
  useEffect(() => { fit.current.children.forEach((c) => { joints.forEach((j, i) => c.setMatrixAt(i, j.m)); c.instanceMatrix.needsUpdate = true; }); }, [joints]);
  useFrame(({ camera }) => { const z = camera.position.z; ref.current.children.forEach((c, i) => { c.visible = parts[i].lo < z + 12 && parts[i].hi > z - 75; });
    let n = 0; while (n < joints.length && joints[n].d < U.uHead.value + 3) n++;
    fit.current.children.forEach((c) => { c.count = n; }); });
  return <><group ref={ref}>{parts.map((p, i) => <mesh key={i} geometry={p.geo} material={coolant} renderOrder={2} />)}</group>
    <group ref={fit}>{FITTING.map(([m, g], i) => <instancedMesh key={i} args={[g, m, joints.length]} frustumCulled={false} />)}</group></>;
}

/* ---------- atmosphere ---------- */
function Weather() {
  const [rain, dust] = useMemo(() => {
    const r = rnd(3), N = 1500, a = new Float32Array(N * 6), tip = new Float32Array(N * 2), M = 420, b = new Float32Array(M * 3), seed = new Float32Array(M);
    for (let i = 0; i < N; i++) { const p = [r() * 46, r() * 26, r() * 60]; a.set([...p, ...p], i * 6); tip[i * 2 + 1] = 1; }
    for (let i = 0; i < M; i++) { b.set([r() * 46, r() * 26, r() * 60], i * 3); seed[i] = r(); }
    const g = new THREE.BufferGeometry(), h = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('tip', new THREE.BufferAttribute(tip, 1));
    h.setAttribute('position', new THREE.BufferAttribute(b, 3)); h.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    return [g, h];
  }, []);
  return <><lineSegments layers={1} geometry={rain} material={rainMaterial} frustumCulled={false} /><points layers={1} geometry={dust} material={dustMaterial} frustumCulled={false} /></>;
}

function Rig({ progress, onStation, onReady, onOpened }) {
  const { scene, camera, size, gl } = useThree();
  const lampA = useRef(), lampB = useRef(), lampLights = useMemo(makeLampLights, []), cool = useRef(), key = useRef(), sky = useRef();
  const maps = useTexture(['/world/sky-night.webp', '/world/sky-dawn.webp', '/world/shore.webp', '/world/water-normals.jpg', '/world/peaks.webp']);
  const water = useMemo(() => {
    maps.forEach((m, i) => {
      m.wrapS = i === 4 ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping; if (i === 3) m.wrapT = THREE.RepeatWrapping;
      m.colorSpace = i < 3 ? THREE.SRGBColorSpace : THREE.NoColorSpace; m.anisotropy = 8; m.needsUpdate = true;
    });
    [U.tNight.value, U.tDawn.value, U.tShore.value, U.tWaves.value, U.tPeaks.value] = maps;
    const w = new Reflector(new THREE.PlaneGeometry(900, 700), { shader: waterShader, textureWidth: 1024, textureHeight: 640, clipBias: 0.01, multisample: 0 });
    Object.assign(w.material.uniforms, U); w.rotation.x = -Math.PI / 2; w.frustumCulled = false;
    // The view is shifted sideways to make room for text; a mirror image needs the opposite shift.
    const reflect = w.onBeforeRender;
    w.onBeforeRender = (r, sc, cam) => { const e = cam.projectionMatrix.elements; e[8] *= -1; reflect(r, sc, cam); e[8] *= -1; };
    return w;
  }, [maps]);
  // Objects are lit by the same sky you see; it is re-captured as the journey moves.
  const env = useMemo(() => { const e = new THREE.Scene(); const m = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 24), skyMaterial); m.frustumCulled = false; e.add(m); return { e, gen: new THREE.PMREMGenerator(gl), rt: null, p: -1, wait: 0 }; }, [gl]);
  useEffect(() => { camera.layers.enable(1); }, [camera]);
  useEffect(listen, []);
  const s = useMemo(() => ({ p: null, c: new THREE.Vector3(), w: new THREE.Vector3(), framed: -1, bolt: 9, boom: 0, station: undefined, frames: 0, mx: 0, my: 0, tx: 0, ty: 0,
    r: { pos: new THREE.Vector3(), look: new THREE.Vector3(), top: new THREE.Color(), horizon: new THREE.Color(), tube: new THREE.Color(), rain: 1, sun: 0, focus: new THREE.Vector3() }, v: new THREE.Vector3() }), []);
  useEffect(() => { scene.fog = new THREE.FogExp2('#000', 0.013); return () => { scene.fog = null; }; }, [scene]);
  useEffect(() => {
    const f = (e) => { if (e.pointerType === 'mouse') { s.tx = e.clientX / innerWidth - 0.5; s.ty = e.clientY / innerHeight - 0.5; } };
    window.addEventListener('pointermove', f); return () => window.removeEventListener('pointermove', f);
  }, [s]);
  // Text sits bottom-left (desktop) or bottom (phone); shift the scene the other way. The opening shot has no text, so it is centred.
  const frame = (k) => {
    const { width: w, height: h } = size, narrow = w < 760;
    camera.fov = narrow ? 58 : 42; camera.aspect = w / h;
    camera.setViewOffset(w, h, narrow ? 0 : -w * 0.15 * k, (narrow ? h * 0.2 : h * 0.03) * k, w, h);
  };
  useEffect(() => { s.framed = -1; return () => camera.clearViewOffset(); }, [camera, size, s]);
  useEffect(() => { const hurry = () => { if (opening.t > 0.4) s.hurry = true; }, on = ['wheel', 'touchmove', 'pointerdown', 'keydown']; on.forEach((n) => addEventListener(n, hurry, { passive: true })); return () => on.forEach((n) => removeEventListener(n, hurry)); }, [s]);
  useFrame(({ clock }, dt) => {
    const d = Math.min(dt, 0.05);
    if (s.p === null) s.p = progress.current;
    // Ease toward the scroll position, but cap the speed so long jumps read as flight.
    const step = (progress.current - s.p) * (1 - Math.exp(-5 * d)), cap = 0.34 * d;
    s.p += THREE.MathUtils.clamp(step, -cap, cap);
    const r = s.r; sampleRig(s.p, r);
    s.mx = THREE.MathUtils.damp(s.mx, s.tx, 3, d); s.my = THREE.MathUtils.damp(s.my, s.ty, 3, d);
    const t = clock.elapsedTime;
    // Opening: close on the phone while it sends, then draw back to where the journey starts.
    if (s.p > 0.02) opening.t = opening.end; else if (opening.set && s.frames > 3) opening.t += d * (s.hurry || progress.current > 0.004 ? 4 : 1);
    const o = opening.t, e = o >= opening.end ? 1 : THREE.MathUtils.smootherstep(o, opening.pull, opening.end);
    if (e !== s.framed) { s.framed = e; frame(e); }
    camera.position.copy(r.pos); s.v.copy(r.look); camera.up.set(0, 1, 0);
    if (e < 1) { const c = pathAt(0, s.c), narrow = size.width < 760, push = Math.min(o, opening.pull) * 0.06; camera.position.lerp(s.w.set(c.x + 0.5, c.y + (narrow ? 4.6 : 3.9) - push, c.z + (narrow ? 3.7 : 3.6) - push), 1 - e); s.v.lerp(s.w.set(c.x + 0.12, c.y - 0.2, c.z + (narrow ? 0.4 : 0.75)), 1 - e); }
    camera.lookAt(s.v); if (!s.opened && o >= opening.text) { s.opened = true; onOpened(); }
    camera.translateX(s.mx * 1.1 + Math.sin(t * 0.3) * 0.08); camera.translateY(-s.my * 0.6 + Math.sin(t * 0.42) * 0.06); camera.rotateY(s.mx * 0.09); camera.rotateX(-s.my * 0.05);
    camera.position.y = Math.max(camera.position.y, WATER_Y + 0.8);
    U.uTime.value = t; U.uDpr.value = gl.getPixelRatio() * size.height / 900;
    U.uHead.value = Math.min(END + 1, -1.6 + (25.6 - camera.position.z) * Math.min(1, Math.max(0, (o - opening.leave) / (opening.end - opening.leave))) ** 2);
    U.uTop.value.copy(r.top); U.uHorizon.value.copy(r.horizon); U.uTube.value.copy(r.tube); led.color.copy(r.tube).multiplyScalar(1.7).addScalar(0.12); cool.current.color.copy(r.tube); U.uRain.value = r.rain; U.uSun.value = r.sun;
    if (scene.fog) scene.fog.color.copy(r.horizon).multiplyScalar(0.7);
    water.position.set(camera.position.x, WATER_Y, camera.position.z - 120);
    camera.updateMatrixWorld(); findTouch(camera); lampLights([lampA.current, lampB.current], r.focus, d);
    // Lightning, far off and seldom, only while it rains; thunder follows a couple of seconds later.
    if (r.rain > 0.5 && (s.bolt -= d) < 0) { s.bolt = 17 + Math.random() * 16; s.struck = t; s.boom = t + 1.8 + Math.random(); U.uBolt.value = 0.5 + (Math.random() - 0.5) * 0.12; }
    const f = t - (s.struck ?? -99); U.uFlash.value = f < 2 ? 0.75 * (1 - Math.exp(-f * 30)) * (Math.exp(-f * 7) + 0.7 * Math.exp(-(((f - 0.42) * 9) ** 2))) : 0;
    if (s.boom && t > s.boom) { s.boom = 0; thunder(); }
    key.current.intensity = 2 + U.uFlash.value * 7;
    cool.current.position.set(r.focus.x + 2.6, r.focus.y - 1.4, r.focus.z + 2.6);
    key.current.position.set(r.focus.x + 5, r.focus.y + 13, r.focus.z + 7); key.current.target.position.copy(r.focus); key.current.target.updateMatrixWorld();
    key.current.color.copy(r.horizon).lerp(WHITE, 0.72);
    if (--env.wait < 0 && Math.abs(env.p - s.p) > 0.02) {
      env.wait = 20; env.p = s.p; const old = env.rt;
      env.rt = env.gen.fromScene(env.e, 0, 0.1, 20); scene.environment = env.rt.texture; if (old) old.dispose();
    }
    scene.environmentIntensity = (1.9 - 0.95 * r.sun) * (1 + U.uFlash.value * 1.5);
    const id = stationAt(s.p); if (id !== s.station) { s.station = id; onStation(id); }
    if (++s.frames > 3 && !s.ready && (opening.set || s.p > 0.02)) { s.ready = true; onReady(); }
  }, -1);
  return <>
    <mesh ref={sky} material={skyMaterial} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[1, 48, 32]} /></mesh>
    <primitive object={water} />
    <pointLight ref={cool} intensity={9} distance={12} decay={2} /><pointLight ref={lampA} color="#ffb873" intensity={0} distance={15} decay={2} /><pointLight ref={lampB} color="#ffb873" intensity={0} distance={15} decay={2} />
    <directionalLight ref={key} intensity={2} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.035} shadow-radius={3}><orthographicCamera attach="shadow-camera" args={[-9, 9, 9, -9, 1, 34]} /></directionalLight></>;
}
const WHITE = new THREE.Color('#fff');

export default function WorldScene({ progress, onStation, onReady, onOpened, activeSkill, tags }) {
  return <>
    <Suspense fallback={null}><Rig progress={progress} onStation={onStation} onReady={onReady} onOpened={onOpened} /><Tube /><Start /></Suspense>
    <Scenes activeSkill={activeSkill} tags={tags} />
    <Finish />
    <Petals /><Smoke /><Weather />
    <EffectComposer multisampling={2}>
      <Bloom mipmapBlur luminanceThreshold={0.95} luminanceSmoothing={0.3} intensity={0.6} radius={0.74} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <Noise premultiply opacity={0.35} /><Vignette offset={0.25} darkness={0.55} />
    </EffectComposer>
  </>;
}
