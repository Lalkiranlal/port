import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { U, smokeLayer } from './shaders';

/* Smoke that behaves like smoke: a small fluid simulation. The pointer pushes the air, the air carries
   the smoke, and fresh smoke seeps back in, so cleared trails close up over a few seconds. */
const VERT = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const HEAD = 'precision highp float;varying vec2 v;uniform vec2 px;uniform float dt,aspect;';
const pass = (body, uniforms) => new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: HEAD + body, depthTest: false, depthWrite: false, toneMapped: false,
  uniforms: { px: { value: new THREE.Vector2() }, dt: { value: 0 }, aspect: { value: 1 }, ...Object.fromEntries(uniforms.map((k) => [k, { value: null }])) },
});

function makeSim() {
  const rt = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const W = 128, H = 80, pair = (w, h) => ({ a: rt(w, h), b: rt(w, h), swap() { [this.a, this.b] = [this.b, this.a]; } });
  const vel = pair(W, H), prs = pair(W, H), dye = pair(384, 240), div = rt(W, H);
  // The far sheets read the smoke off-centre; mirror it there, or its edge smears into flat streaks.
  [dye.a, dye.b].forEach((t) => { t.texture.wrapS = t.texture.wrapT = THREE.MirroredRepeatWrapping; });
  const m = {
    move: pass(`uniform sampler2D tV;uniform vec2 p0,p1,push;uniform float time;
      void main(){vec2 c=v-dt*texture2D(tV,v).xy;vec2 u=texture2D(tV,c).xy*exp(-dt*1.1);
      vec2 s=vec2(aspect,1.),a=(v-p0)*s,b=(p1-p0)*s;float h=clamp(dot(a,b)/max(dot(b,b),1e-6),0.,1.);float d=length(a-b*h);
      u+=push*1.5*exp(-d*d/.0075);
      u+=dt*.010*vec2(sin(v.y*9.+time*.31)+sin(v.y*4.-time*.2),cos(v.x*8.-time*.27));
      vec2 e=smoothstep(vec2(0.),vec2(.04),v)*smoothstep(vec2(0.),vec2(.04),1.-v);gl_FragColor=vec4(u*e.x*e.y,0.,1.);}`, ['tV', 'p0', 'p1', 'push', 'time']),
    div: pass('uniform sampler2D tV;void main(){float l=texture2D(tV,v-vec2(px.x,0.)).x,r=texture2D(tV,v+vec2(px.x,0.)).x,b=texture2D(tV,v-vec2(0.,px.y)).y,t=texture2D(tV,v+vec2(0.,px.y)).y;gl_FragColor=vec4(.5*((r-l)/px.x+(t-b)/px.y));}', ['tV']),
    prs: pass('uniform sampler2D tP,tD;void main(){vec2 k=1./(px*px);float l=texture2D(tP,v-vec2(px.x,0.)).x,r=texture2D(tP,v+vec2(px.x,0.)).x,b=texture2D(tP,v-vec2(0.,px.y)).x,t=texture2D(tP,v+vec2(0.,px.y)).x;gl_FragColor=vec4(((l+r)*k.x+(b+t)*k.y-texture2D(tD,v).x)/(2.*(k.x+k.y)));}', ['tP', 'tD']),
    sub: pass('uniform sampler2D tV,tP;void main(){float l=texture2D(tP,v-vec2(px.x,0.)).x,r=texture2D(tP,v+vec2(px.x,0.)).x,b=texture2D(tP,v-vec2(0.,px.y)).x,t=texture2D(tP,v+vec2(0.,px.y)).x;gl_FragColor=vec4(texture2D(tV,v).xy-.85*.5*vec2((r-l)/px.x,(t-b)/px.y),0.,1.);}', ['tV', 'tP']),
    dye: pass(`uniform sampler2D tV,tS;uniform vec2 p0,p1,push,drift;uniform float time,fill;
      float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
      void main(){vec2 q=v*vec2(aspect,1.)*vec2(2.3,3.7)+drift;
      float w=fbm(q+vec2(time*.03,time*.012));float src=smoothstep(.34,.70,fbm(q+vec2(w,1.-w)*2.3-vec2(time*.045,time*.02)));
      float s=texture2D(tS,v-dt*texture2D(tV,v).xy).x;
      vec2 k=vec2(aspect,1.),a=(v-p0)*k,b=(p1-p0)*k;float h=clamp(dot(a,b)/max(dot(b,b),1e-6),0.,1.);float d=length(a-b*h);
      s*=1.-min(.75,length(push)*4.)*exp(-d*d/.0034);
      gl_FragColor=vec4(mix(s,src,fill),0.,0.,1.);}`, ['tV', 'tS', 'p0', 'p1', 'push', 'drift', 'time', 'fill']),
  };
  ['p0', 'p1', 'push'].forEach((k) => { const s = new THREE.Vector2(-9, -9); m.move.uniforms[k].value = s; m.dye.uniforms[k].value = s; });
  m.dye.uniforms.drift.value = new THREE.Vector2();
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  let first = true;
  return {
    dye, m,
    step(gl, dt, aspect, time) {
      const old = gl.getRenderTarget(), run = (mat, to, set) => { Object.entries(set).forEach(([k, x]) => { mat.uniforms[k].value = x; }); mat.uniforms.px.value.set(1 / to.width, 1 / to.height); mat.uniforms.dt.value = dt; mat.uniforms.aspect.value = aspect; quad.material = mat; gl.setRenderTarget(to); gl.render(scene, cam); };
      run(m.move, vel.b, { tV: vel.a.texture, time }); vel.swap();
      run(m.div, div, { tV: vel.a.texture });
      for (let i = 0; i < 10; i++) { run(m.prs, prs.b, { tP: prs.a.texture, tD: div.texture }); prs.swap(); }
      run(m.sub, vel.b, { tV: vel.a.texture, tP: prs.a.texture }); vel.swap();
      run(m.dye, dye.b, { tV: vel.a.texture, tS: dye.a.texture, time, fill: first ? 1 : 1 - Math.exp(-dt * 0.32) }); dye.swap(); first = false;
      gl.setRenderTarget(old);
    },
  };
}

const LAYERS = [smokeLayer(74, [0.13, 0.07], 0.62), smokeLayer(40, [-0.09, 0.04], 0.5), smokeLayer(21, [0, 0], 0.62)];
const sheet = new THREE.PlaneGeometry(2, 2);

export default function Smoke() {
  const { gl, size, camera } = useThree();
  const sim = useMemo(makeSim, []);
  const ptr = useMemo(() => ({ now: new THREE.Vector2(-9, -9), was: new THREE.Vector2(-9, -9), fresh: true }), []);
  useEffect(() => {
    const move = (e) => { ptr.now.set(e.clientX / innerWidth, 1 - e.clientY / innerHeight); if (ptr.fresh) { ptr.was.copy(ptr.now); ptr.fresh = false; } };
    const gone = () => { ptr.fresh = true; }, up = (e) => { if (e.pointerType !== 'mouse') gone(); };
    const on = [[window, 'pointermove', move], [window, 'pointerdown', move], [window, 'pointercancel', gone], [window, 'pointerup', up], [document.documentElement, 'pointerleave', gone]];
    on.forEach(([t, n, f]) => t.addEventListener(n, f, { passive: true })); return () => on.forEach(([t, n, f]) => t.removeEventListener(n, f));
  }, [ptr]);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.033), aspect = size.width / size.height, u = sim.m.move.uniforms;
    u.p0.value.copy(ptr.was); u.p1.value.copy(ptr.now);
    u.push.value.subVectors(ptr.now, ptr.was).multiplyScalar(0.55 / Math.max(delta, 0.008)).clampLength(0, 1.6).multiplyScalar(0.35);
    const speed = u.push.value.length(); ptr.was.copy(ptr.now);
    // Smoke slides past as the camera travels and turns.
    sim.m.dye.uniforms.drift.value.set(camera.position.x * 0.05, camera.position.z * -0.035);
    sim.step(gl, dt, aspect, clock.elapsedTime);
    U.tSmoke.value = sim.dye.a.texture; gl.getDrawingBufferSize(U.uRes.value);
    U.uPointer.value.lerp(ptr.now, 1 - Math.exp(-14 * dt)); U.uStir.value = THREE.MathUtils.damp(U.uStir.value, Math.min(1, speed * 5), speed > 0.02 ? 10 : 1.6, dt);
  }, -0.5);
  return LAYERS.map((m, i) => <mesh key={i} geometry={sheet} material={m} layers={1} renderOrder={5 + i} frustumCulled={false} />);
}
