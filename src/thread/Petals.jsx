import { useMemo } from 'react';
import * as THREE from 'three';
import { petalMaterial } from './shaders';
import { rnd } from './kit';

/* Fallen cherry petals, gathered in loose rafts and drifting on the lake. */
const COUNT = 700;
function petalGeometry() {
  const g = new THREE.InstancedBufferGeometry(), R = 7, C = 6, pos = [], idx = [];
  for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++) {
    const v = i / R, u = (j / C) * 2 - 1, w = 0.42 * Math.sin(Math.PI * v ** 0.72 * 0.86) + 0.035 * (1 - v);
    // Rounded tip with the small notch every cherry petal has, cupped along its length.
    const y = v - 0.5 - (v ** 5) * (0.13 * (1 - Math.abs(u)) ** 2 + 0.1 * u ** 4);
    pos.push(u * w, y, 0.34 * u * u * w + 0.16 * (v - 0.45) ** 2);
    if (i < R && j < C) { const m = i * (C + 1) + j, l = m + C + 1; idx.push(m, m + 1, l, l, m + 1, l + 1); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const r = rnd(11), n = COUNT, at = new Float32Array(n * 3), seed = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    let x = r() * 36, z = r() * 44;
    if (i % 4) { const k = Math.floor(r() * 26); x = (k * 13.7) % 36 + (r() + r() - 1) * 2.6; z = (k * 23.9) % 44 + (r() + r() - 1) * 1.5; } // rafts
    at.set([x, 0, z], i * 3); seed.set([r(), r(), r()], i * 3);
  }
  g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 3)); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 3)); g.instanceCount = n;
  return g;
}
export default function Petals() {
  const geo = useMemo(petalGeometry, []);
  return <mesh layers={1} geometry={geo} material={petalMaterial} frustumCulled={false} />;
}
