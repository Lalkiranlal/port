/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { U } from './shaders';

/* What the cursor is over. Targets are loose spheres rather than exact shapes, so reactions feel generous. */
export const pointer = { on: false, ndc: new THREE.Vector2(), ray: new THREE.Raycaster() };
const targets = new Set(), c = new THREE.Vector3();
const shown = (o) => { for (let n = o; n; n = n.parent) if (!n.visible) return false; return true; };
export function listen() {
  let timer;
  const at = (e) => { pointer.ndc.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); pointer.on = !e.target.closest?.('button,a,dialog'); };
  const move = (e) => { if (e.pointerType === 'mouse') at(e); };
  const down = (e) => { if (e.pointerType !== 'mouse') { at(e); clearTimeout(timer); timer = setTimeout(() => { pointer.on = false; }, 1400); } };
  const off = () => { pointer.on = false; };
  addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', down, { passive: true }); document.documentElement.addEventListener('pointerleave', off);
  return () => { clearTimeout(timer); removeEventListener('pointermove', move); removeEventListener('pointerdown', down); document.documentElement.removeEventListener('pointerleave', off); };
}
/* Once a frame: the nearest target under the cursor is hit, all others are not. */
export function findTouch(camera) {
  let best = null, near = 30;
  if (pointer.on) {
    pointer.ray.setFromCamera(pointer.ndc, camera);
    targets.forEach((h) => {
      const o = h.ref.current; if (!o || !shown(o)) return;
      o.localToWorld(c.set(...h.offset)); const d = c.distanceTo(camera.position);
      if (d < near && pointer.ray.ray.distanceSqToPoint(c) < h.r * h.r) { near = d; best = h; }
    });
  }
  targets.forEach((h) => { const hit = h === best; if (hit && !h.hit) h.enter?.(); h.hit = hit; });
}
/* v eases between 0 and 1. r is in world units, offset in the object's own. */
export function useTouch(ref, r, offset = [0, 0, 0], enter) {
  const h = useMemo(() => ({ v: 0, hit: false }), []);
  Object.assign(h, { ref, r, offset, enter });
  useEffect(() => { targets.add(h); return () => targets.delete(h); }, [h]);
  useFrame((_, d) => { h.v = THREE.MathUtils.damp(h.v, h.hit ? 1 : 0, h.hit ? 7 : 2.4, Math.min(d, 0.05)); });
  return h;
}
/* A ring spreading on the water from a point. */
let next = 0;
export function ripple(x, z, strength = 1) { U.uRip.value[next].set(x, z, U.uTime.value, strength); next = (next + 1) % U.uRip.value.length; }
const wp = new THREE.Vector3();
export const rippleAt = (o, k) => { if (o) { o.getWorldPosition(wp); ripple(wp.x, wp.z, k); } };

/* Something with weight: brushed by the cursor it tips away, rocks, and settles. */
export function Nudge({ r = 1.4, offset = [0, 1, 0], amt = 0.05, wet = false, children, ...props }) {
  const ref = useRef(), inner = useRef(), s = useMemo(() => ({ x: 0, z: 0, vx: 0, vz: 0 }), []);
  useTouch(ref, r, offset, () => {
    const d = pointer.ray.ray.direction, a = Math.atan2(d.x, d.z) - ref.current.rotation.y; s.vx += Math.cos(a) * amt * 9; s.vz -= Math.sin(a) * amt * 9;
    if (wet) rippleAt(ref.current, 0.8);
  });
  useFrame((_, dt) => { const d = Math.min(dt, 0.033); ['x', 'z'].forEach((k) => { const v = `v${k}`; s[v] += (-95 * s[k] - 5.5 * s[v]) * d; s[k] += s[v] * d; }); inner.current.rotation.set(s.x, 0, s.z); });
  return <group ref={ref} {...props}><group ref={inner}>{children}</group></group>;
}

/* ---------- lanterns ---------- */
export const lamps = new Set();
export const flameMaterial = () => new THREE.ShaderMaterial({
  uniforms: { uTime: U.uTime, uK: { value: 1 }, uSeed: { value: 0 }, uLean: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 v;uniform float uK;void main(){v=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[1].xyz);c.xy+=vec2(position.x*(.7+.3*uK),(position.y+.5)*(.45+.55*uK))*s*vec2(.026,.040);gl_Position=projectionMatrix*c;}',
  fragmentShader: `varying vec2 v;uniform float uTime,uK,uSeed,uLean;
    void main(){float t=uTime*7.+uSeed*17.,y=v.y,x=v.x-.5;
    x-=uLean*y*y*.35+(sin(y*5.-t)+.6*sin(y*9.-t*1.7))*.035*y;
    float w=.40*pow(y,.42)*pow(max(1.-y,0.),.72)+.001,d=abs(x)/w;
    float body=smoothstep(1.,.45,d),core=smoothstep(.75,.0,d)*smoothstep(.10,.34,y);
    // Blue where the vapour burns clean at the wick, then a dark gap, then bright soot glowing yellow to orange.
    vec3 c=mix(vec3(1.9,.52,.08),vec3(3.6,2.3,1.0),core)*smoothstep(.10,.36,y)*mix(1.,.72,y)+vec3(.05,.13,.55)*smoothstep(.30,.04,y);
    gl_FragColor=vec4(c*body*smoothstep(0.,.05,y)*min(uK*1.6,1.),1.);}`,
});
/* Keep the two warm lights on the two brightest lanterns near the subject; dim before moving, so light never jumps. */
export function makeLampLights() {
  const state = [{ k: 0 }, { k: 0 }], p = new THREE.Vector3();
  return (lights, focus, d) => {
    const all = [...lamps].filter((l) => l.level > 0.05 && shown(l.ref.current)).map((l) => { l.ref.current.getWorldPosition(l.at); return { l, w: l.level / (3 + l.at.distanceToSquared(focus)) }; }).sort((a, b) => b.w - a.w).slice(0, 2).map((x) => x.l);
    state.forEach((s, i) => {
      if (!all.includes(s.l) || s.l === state[1 - i].l) { s.k = THREE.MathUtils.damp(s.k, 0, 14, d); if (s.k < 0.03) s.l = all.find((l) => l !== state[1 - i].l); } else s.k = THREE.MathUtils.damp(s.k, 1, 9, d);
      const g = lights[i]; g.intensity = s.l ? s.k * s.l.level * 9.5 : 0; if (s.l) g.position.copy(p.copy(s.l.at)).y += 0.5;
    });
  };
}
