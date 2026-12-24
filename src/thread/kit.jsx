/* eslint-disable react-refresh/only-export-components */
import { Suspense, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { WATER_Y, pathAt } from './path';
import { weathered } from './shaders';

/* The opening shot, in seconds. The phone starts it once it is on stage; scrolling or pressing anything hurries it along. */
export const opening = { t: 0, set: false, wake: 0.7, send: 1.5, leave: 2.5, delivered: 4.1, pull: 4.3, text: 6.1, end: 7.2 };
export const rnd = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

/* A round tube along { p, d } points. Returns rings so long tubes can be cut into lengths. */
export function ringsOf(points, R, { step = 0.14, plug = false } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((q) => q.p), false, 'centripetal'), last = points.length - 1, rings = [];
  const ref = new THREE.Vector3(), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); let s = 0, prev = null;
  for (let i = 0; i < last; i++) {
    const n = Math.max(2, Math.ceil(points[i].p.distanceTo(points[i + 1].p) / step));
    for (let k = 0; k < n + (i === last - 1 ? 1 : 0); k++) {
      const u = (i + k / n) / last, p = curve.getPoint(u); curve.getTangent(u, t);
      if (!prev) ref.set(Math.abs(t.y) > 0.9 ? 1 : 0, Math.abs(t.y) > 0.9 ? 0 : 1, 0); else s += p.distanceTo(prev);
      a.copy(ref).addScaledVector(t, -ref.dot(t)).normalize(); ref.copy(a); b.crossVectors(t, a); prev = p;
      rings.push({ p, a: a.clone(), b: b.clone(), s, d: points[i].d + (points[i + 1].d - points[i].d) * (k / n), R });
    }
  }
  if (plug) rings.forEach((r) => { const e = Math.min(1, Math.min(r.s, s - r.s) / 0.9); r.R = R * (0.5 + 0.5 * e * e * (3 - 2 * e)); });
  return rings;
}
/* `led` is how close a ring is to a lit fitting, 0 to 1. */
export function skin(rings, S = 24) {
  const pos = [], nor = [], uv = [], al = [], ax = [], led = [], idx = [], t = new THREE.Vector3();
  rings.forEach((r, i) => { t.crossVectors(r.a, r.b); for (let j = 0; j <= S; j++) {
    const f = (j / S) * Math.PI * 2, c = Math.cos(f), n = Math.sin(f), x = r.a.x * c + r.b.x * n, y = r.a.y * c + r.b.y * n, z = r.a.z * c + r.b.z * n;
    pos.push(r.p.x + x * r.R, r.p.y + y * r.R, r.p.z + z * r.R); nor.push(x, y, z); uv.push(r.s, j / S); al.push(r.d); ax.push(t.x, t.y, t.z); led.push(r.led || 0);
    if (i < rings.length - 1 && j < S) { const m = i * (S + 1) + j, l = m + S + 1; idx.push(m, m + 1, l, l, m + 1, l + 1); }
  } });
  const g = new THREE.BufferGeometry(), f32 = (v, n) => new THREE.Float32BufferAttribute(v, n);
  g.setAttribute('position', f32(pos, 3)); g.setAttribute('normal', f32(nor, 3)); g.setAttribute('uv', f32(uv, 2)); g.setAttribute('along', f32(al, 1)); g.setAttribute('axis', f32(ax, 3)); g.setAttribute('led', f32(led, 1)); g.setIndex(idx);
  return g;
}
/* One of the finer tubes that leave the main line at offset (dx, dy) and rejoin it. */
export function strand(z, half, dx, dy, r, twist = 0) {
  const pts = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28, b = Math.sin(Math.PI * t) ** 1.4, a = twist * (t - 0.5), c = Math.cos(a), s = Math.sin(a), Z = z + half - t * half * 2;
    pts.push({ p: pathAt(Z).add(new THREE.Vector3((dx * c - dy * s) * b, (dx * s + dy * c) * b, 0)), d: -Z });
  }
  return skin(ringsOf(pts, r), 16);
}

/* Loads its contents on approach, and draws them only while close. */
export function Near({ z, children, reach = 62 }) {
  const ref = useRef(), [load, setLoad] = useState(false);
  const pos = useMemo(() => pathAt(z), [z]);
  useFrame(({ camera }) => { const d = camera.position.z - z; ref.current.visible = d > -44 && d < reach; if (!load && d < 130) setLoad(true); });
  return <group ref={ref} position={pos}>{load && <Suspense fallback={null}>{children}</Suspense>}</group>;
}
/* Height of the water surface in a station's local space. */
export const waterAt = (z) => WATER_Y - pathAt(z).y;

const pane = new THREE.MeshStandardMaterial({ color: '#dfe6ea', transparent: true, opacity: 0.1, roughness: 0.06, metalness: 0.1, depthWrite: false });
const clearGlass = (o) => o.traverse((m) => { if (m.isMesh && /glass$|lense/i.test(m.material.name)) m.material = pane; });
export function useModel(name) { return useGLTF(`/world/models/${name}.glb`).scene; }
export function Model({ name, s = 1, tweak, ...props }) {
  const src = useModel(name);
  const obj = useMemo(() => { const o = src.clone(true); clearGlass(o); tweak?.(o); o.traverse((m) => { if (m.isMesh && m.material !== pane) { weathered(m.material); m.castShadow = m.receiveShadow = true; } }); return o; }, [src]); // eslint-disable-line react-hooks/exhaustive-deps
  return <group {...props}><primitive object={obj} scale={s} /></group>;
}
/* Gentle movement for things that float. */
export function Bob({ children, amp = 0.12, seed = 0, ...props }) {
  const ref = useRef();
  useFrame(({ clock }) => { const t = clock.elapsedTime + seed * 9; ref.current.position.y = Math.sin(t * 0.8) * amp; ref.current.rotation.set(Math.sin(t * 0.6) * amp * 0.35, 0, Math.cos(t * 0.7) * amp * 0.35); });
  return <group {...props}><group ref={ref}>{children}</group></group>;
}
export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
