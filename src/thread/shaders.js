import * as THREE from 'three';
import { FIBRE, WATER_Y } from './path';

// One set of uniforms shared by every custom material; updated once per frame in Rig.
export const U = {
  uTime: { value: 0 }, uHead: { value: 0 }, uTop: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() },
  uTube: { value: new THREE.Color(0.1, 0.4, 1.4) }, uFlash: { value: 0 }, uBolt: { value: 0.5 }, uRip: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uSun: { value: 0 }, uRain: { value: 1 }, uDpr: { value: 1 },
  tNight: { value: null }, tDawn: { value: null }, tPeaks: { value: null }, tShore: { value: null }, tSmoke: { value: null }, uPointer: { value: new THREE.Vector2(-9, -9) }, uStir: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, tWaves: { value: null },
};
const NOISE = /* glsl */`
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`;
// Photographed skies and a shoreline of scanned trees, graded per station.
const SKY = /* glsl */`
uniform vec3 uTop,uHorizon;uniform float uSun,uTime,uFlash,uBolt;uniform sampler2D tNight,tDawn,tShore,tPeaks;
float vns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbms(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vns(p);p=p*2.03+5.7;a*=.5;}return s;}
const vec3 MOON=vec3(.366,.176,-.914);
// A low full moon behind thin cloud. Its seas are the darker patches.
vec3 moon(vec3 c,vec3 d){
  vec3 x=normalize(cross(vec3(0.,1.,0.),MOON)),y=cross(MOON,x);vec2 p=vec2(dot(d,x),dot(d,y))/.034;float l=length(p),up=step(0.,dot(d,MOON))*(1.-smoothstep(.1,.6,uSun));
  float seas=smoothstep(.42,.62,fbms(p*1.25+3.1)),veil=1.-.5*smoothstep(.02,.22,dot(c,vec3(.33)));
  vec3 face=mix(vec3(2.1,1.98,1.86),vec3(.98,.94,.98),seas*.85)*(1.-.35*l*l)*(.9+.2*fbms(p*7.));
  c=mix(c,face*veil,smoothstep(1.,.965,l)*up*.94);
  return c+vec3(.92,.84,.90)*up*(.22*exp(-max(l-1.,0.)*1.1)+.13*exp(-l*.24))*veil;
}
// Mount Fuji and the hills around it, from real elevation data seen across Lake Kawaguchi.
// peaks.webp: r = lit surface, g = how much air lies in front, a = coverage; it spans the half circle ahead.
vec3 hills(vec3 c,vec3 d){
  float a=atan(d.x,-d.z);if(d.y<0.||d.y>.255)return c;
  vec4 k=textureLod(tPeaks,vec2(a/3.14159+.5,asin(d.y)/.26),0.);float night=1.-smoothstep(.1,.7,uSun);
  vec3 air=mix(c,uHorizon*(.5+.2*night),.5),lit=pow(k.r,2.2)*(uHorizon*(.9+.9*night)+mix(vec3(.50,.38,.30),vec3(.20,.21,.26),night));
  float mist=clamp(k.g*.62+.5*smoothstep(.085,.015,d.y),0.,.94);
  return mix(c,mix(lit,air,mist),k.a);
}
vec3 skyColor(vec3 d){
  float az=atan(d.x,-d.z)/6.28318+.5, v=1.-acos(clamp(d.y,-.06,1.))/3.14159*1.8618;
  vec3 n=textureLod(tNight,vec2(az+.10+uTime*.00025,v),0.).rgb, m=textureLod(tDawn,vec2(az+.115,v),0.).rgb;
  vec3 hue=uHorizon/max(dot(uHorizon,vec3(.3,.5,.2)),.001);
  n=pow(n,vec3(1.35))*vec3(.36,.42,.52)*mix(vec3(1.),hue,.16);
  m=pow(m,vec3(1.15))*vec3(1.12,.86,.70);
  // Lightning far off, lighting the clouds from inside.
  float b=abs(fract(az-uBolt+.5)-.5);n+=(n*7.+vec3(.05,.06,.09))*uFlash*(.35+exp(-b*b*90.)*2.2);
  return mix(n,m,smoothstep(.05,.8,uSun));
}
vec3 shore(vec3 c,vec3 d){
  float az=atan(d.x,-d.z)/6.28318+.5;vec3 haze=c;
  // shore.webp holds two rows, premultiplied: a distant forest above, the nearer groves below.
  float night=1.-smoothstep(.1,.7,uSun);
  vec3 light=haze*.75+uHorizon*.45+mix(vec3(.10,.07,.05),vec3(.05,.055,.075),night);
  vec4 f=textureLod(tShore,vec2(az*8.+.37,.672+.326*clamp((d.y-.003)/.052,0.,1.)),.6);
  c=c*(1.-f.a)+mix(f.rgb*light,haze*.62*f.a,.55+.3*smoothstep(.03,.0,d.y))*step(0.,d.y)*step(d.y,.055)+c*f.a*(1.-step(0.,d.y)*step(d.y,.055));
  vec4 t=textureLod(tShore,vec2(az*5.,.002+.628*clamp((d.y-.003)/.118,0.,1.)),0.);t*=step(d.y,.121);
  c=c*(1.-t.a)+mix(t.rgb*light*2.3,haze*.55*t.a,.04+.36*smoothstep(.035,.0,d.y));
  c=mix(c,haze*.10,smoothstep(.006,.003,d.y));
  float cell=floor(az*300.),r=hash(vec2(cell,3.));
  if(r>.86)c+=vec3(1.,.6,.26)*(1.-uSun)*1.6*smoothstep(.0016,.0,length(vec2((fract(az*300.)-.5)*.0209,d.y-.007-.006*hash(vec2(cell,8.)))));
  return c;
}`;

// Colour and shape of the smoke at a point on screen; shared by the smoke layers and the water's surface.
const SMOKE = /* glsl */`
uniform sampler2D tSmoke;uniform vec3 uTube;uniform vec2 uPointer,uRes;uniform float uStir,uFlash;
vec4 smokeAt(vec2 uv,vec2 shift,vec3 top,vec3 horizon,float sun){
  float s=texture2D(tSmoke,uv+shift).x,lit=clamp(.5+(s-texture2D(tSmoke,uv+shift+vec2(.012,.024)).x)*3.,0.,1.);
  vec3 tone=mix(top,horizon,.6);float l=dot(tone,vec3(.3,.5,.2));
  vec3 c=mix(tone,vec3(l),.35)*mix(.55,2.9,lit)+vec3(.022,.034,.056)*(1.-sun)*(.5+3.*lit);
  c*=1.+uFlash*1.6;vec2 d=(uv-uPointer)*vec2(uRes.x/uRes.y,1.);
  c+=(uTube*.45+.06)*uStir*exp(-dot(d,d)/.016)*(.3+lit);
  return vec4(c,s);
}`;
/* One sheet of smoke standing a set distance ahead of the camera. */
export const smokeLayer = (dist, shift, alpha) => new THREE.ShaderMaterial({
  uniforms: { ...U, uDist: { value: dist }, uShift: { value: new THREE.Vector2(...shift) }, uAlpha: { value: alpha } }, transparent: true, depthWrite: false, toneMapped: false,
  vertexShader: `uniform float uDist;varying vec2 vS;varying float vY;void main(){vS=position.xy*.5+.5;mat4 P=projectionMatrix;
    vec3 e=vec3((position.x+P[2][0])*uDist/P[0][0],(position.y+P[2][1])*uDist/P[1][1],-uDist);vY=(inverse(viewMatrix)*vec4(e,1.)).y;
    gl_Position=vec4(position.xy,(P[3][2]-P[2][2]*uDist)/uDist,1.);}`,
  fragmentShader: `varying vec2 vS;varying float vY;uniform vec3 uTop,uHorizon;uniform float uSun,uAlpha;uniform vec2 uShift;${SMOKE}
    void main(){vec4 k=smokeAt(vS,uShift,uTop,uHorizon,uSun);float low=smoothstep(0.,4.,vY-(${WATER_Y.toFixed(1)}));
    gl_FragColor=vec4(k.rgb,k.a*uAlpha*low*mix(.62,1.,exp(-max(vY,0.)*.05)));}`,
});

export const skyMaterial = new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false,
  vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=0.;}`,
  fragmentShader: `varying vec3 vD;${NOISE}${SKY}void main(){vec3 d=normalize(vD);gl_FragColor=vec4(shore(hills(moon(skyColor(d),d),d),d),1.);}`,
});

// Used with three's Reflector, which supplies tDiffuse and textureMatrix.
export const waterShader = {
  name: 'Water',
  uniforms: { tDiffuse: { value: null }, color: { value: null }, textureMatrix: { value: null } },
  vertexShader: `uniform mat4 textureMatrix;varying vec4 vR;varying vec3 vW;void main(){vR=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec4 vR;varying vec3 vW;uniform sampler2D tDiffuse,tWaves;uniform float uRain,uTime,uSun;uniform vec3 uHorizon,uTop;uniform vec4 uRip[6];
  ${NOISE}${SMOKE}
  vec2 rings(vec2 p,float k){vec2 c=floor(p),f=fract(p)-.5;float r=hash(c+k),t=fract(uTime*.75+r*7.);
    vec2 o=f-(vec2(hash(c+k+floor(uTime*.75+r*7.)),hash(c+k+9.))-.5)*.5;float l=length(o),w=l-t*.42;
    return o/max(l,.01)*sin(w*70.)*exp(-w*w*900.)*(1.-t);}
  void main(){
    vec3 v=vW-cameraPosition;float dist=length(v);v/=dist;vec2 p=vW.xz;
    vec2 n=(texture2D(tWaves,p*.031+vec2(uTime*.006,uTime*.011)).xy+texture2D(tWaves,p*.077-vec2(uTime*.013,-uTime*.009)).xy
      +texture2D(tWaves,p*.21+vec2(-uTime*.02,uTime*.03)).xy)*2./3.-1.;
    float near=smoothstep(34.,6.,dist);
    if(near>0.)n+=uRain*near*.55*(rings(p*.9,1.)+rings(p*1.35+3.7,5.));
    for(int i=0;i<6;i++){vec2 o=p-uRip[i].xy;float t=uTime-uRip[i].z,l=length(o),w=l-t*1.5;
      if(t<5.)n+=o/max(l,.05)*sin(w*8.)*exp(-w*w*2.2)*exp(-t*.95)*smoothstep(0.,.25,t)*uRip[i].w*1.5;}
    float calm=1./(1.+dist*.03);
    vec2 uv=vR.xy/vR.w,o=vec2(n.x*.035,n.y*.10)*(.35+calm);
    vec3 r=vec3(0.);for(int i=0;i<5;i++){float k=float(i)*.25+.45;r+=min(texture2D(tDiffuse,uv+o*k).rgb,vec3(3.));}r*=.2;
    float fr=.10+.90*pow(1.-clamp(-v.y+n.y*.08,0.,1.),3.5);
    vec3 c=mix(uHorizon*.035+uTop*.12,r,fr);
    c=mix(c,r,smoothstep(90.,300.,dist));
    vec4 k=smokeAt(gl_FragCoord.xy/uRes,vec2(0.),uTop,uHorizon,uSun);c=mix(c,k.rgb,k.a*mix(.34,.72,smoothstep(8.,40.,dist)));
    gl_FragColor=vec4(c,1.);
  }`,
};

/* PC water-cooling tube: thick clear acrylic with glowing coolant in the bore. Each pixel works out where it sits
   across the tube and bends the view ray by acrylic's refractive index, which is why the coolant looks wider than the bore. */
export function coolantMaterial({ gap = false, level = 1 } = {}) {
  const uLevel = { value: level };
  const m = new THREE.MeshPhysicalMaterial({ color: '#02060f', transparent: true, roughness: 0.05, metalness: 0, ior: 1.49, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.5 });
  m.userData.uLevel = uLevel;
  m.customProgramCacheKey = () => `coolant-${gap}`;
  m.onBeforeCompile = (p) => {
    Object.assign(p.uniforms, { uHead: U.uHead, uTime: U.uTime, uTube: U.uTube, uPointer: U.uPointer, uRes: U.uRes, uRain: U.uRain, uFlash: U.uFlash, uLevel });
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nattribute float along,led;attribute vec3 axis;varying float vD,vLed,vLen,vAng;varying vec3 vAxis;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=along;vLed=led;vLen=uv.x;vAng=uv.y;vAxis=normalMatrix*axis;');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', `#include <common>
      varying float vD,vLed,vLen,vAng;varying vec3 vAxis;uniform vec2 uPointer,uRes;uniform float uRain,uFlash,uHead,uTime,uLevel;uniform vec3 uTube;
      float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float swirl(vec2 p){float a=.55,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
      // Rain standing on the outside in beads: offset within the bead, and how far from its rim.
      vec3 bead(vec2 p){vec2 c=floor(p);c.y=mod(c.y,12.);float k=h2(c+5.),r=.16+.30*h2(c+31.);vec2 o=fract(p)-.5-(vec2(h2(c+11.),h2(c+17.))-.5)*(1.-2.*r);
        return vec3(o/r,step(.52,k)*(1.-smoothstep(.86,1.,length(o)/r)));}
      // Small air bubbles carried along; x is across the bore, y along it, both in tube radii.
      vec2 bubbles(vec2 p,float n){float c=floor(p.y/n),k=h2(vec2(c,n));vec2 o=vec2((k-.5)*1.1,(c+.5)*n)-p;float r=.05+.10*h2(vec2(c,n+3.)),d=length(o)/r;
        float on=step(.45,h2(vec2(c,n+7.)));return on*vec2(smoothstep(.55,.9,d)*smoothstep(1.08,.95,d),smoothstep(.34,.1,length(o/r-vec2(-.35,-.35))));}`)
      .replace('#include <map_fragment>', `${gap ? `if(abs(vD-(${(-FIBRE.z).toFixed(1)}))<${FIBRE.half.toFixed(1)})discard;` : ''}
        vec3 tN=normalize(vNormal),tT=normalize(vAxis),tV=normalize(vViewPosition),tP=normalize(tV-dot(tV,tT)*tT);
        float near0=1.-smoothstep(.12,.5,fwidth(vLen)*13.);
        vec3 be=bead(vec2(vLen*13.,vAng*12.));be.z*=near0*smoothstep(.0,.5,uRain+.15);vec3 tS=normalize(tN+(tT*be.x+cross(tT,tN)*be.y)*.75*be.z);
        float across=dot(tN,cross(tT,tP)),bent=abs(across)/1.49,aa=fwidth(bent)+.004;
        const float BORE=.52;
        float bore=1.-smoothstep(BORE-aa,BORE+aa,bent),deep=sqrt(max(1.-bent*bent/(BORE*BORE),0.));
        float full=1.-smoothstep(-.03,.03,vD-uHead),wall=1.-bore,edge=smoothstep(.90,1.,abs(across));
        // Clear wall, dark where light can't get through the rim; dense coolant; an empty bore ahead of the flow.
        diffuseColor.a=mix(.16+.5*edge,mix(.07,.66+.30*deep,full),bore);
        // The run ahead of the flow fades in as you approach it.
        float ahead=1.-smoothstep(3.,11.,vD-uHead);if(ahead<=0.)discard;diffuseColor.a*=ahead;`)
      .replace('#include <emissivemap_fragment>', `{
        float fine=1.-smoothstep(.15,.6,fwidth(vLen)*8.),flow=vLen*7.7-uTime*3.2;
        float side=across/(1.49*BORE)+be.y*be.z*.9;
        // Pearl in the coolant, near and far side of the bore moving at slightly different speeds.
        vec2 q=vec2(flow*.20,side*1.1);float w=swirl(q+vec2(0.,uTime*.12));
        float near=swirl(q*vec2(1.,1.6)+vec2(w*2.4,w*1.3)),far=swirl(q*vec2(.8,1.3)+vec2(uTime*.22+9.,-w*1.7));
        float pearl=mix(.45,smoothstep(.28,.78,near*.65+far*.4),fine);
        vec3 lit=uTube/max(max(uTube.r,uTube.g),uTube.b),pale=mix(lit,vec3(1.),.55);
        vec3 fluid=mix(uTube*lit*.30,uTube*1.1,pearl)+pale*pow(pearl,4.)*.6;
        float pulse=fract(-vD*.07+uTime*.28);pulse=smoothstep(0.,.04,pulse)*exp(-(pulse-.04)*7.);
        vec2 cur=(gl_FragCoord.xy/uRes-uPointer)*vec2(uRes.x/uRes.y,1.);float warm=exp(-dot(cur,cur)*70.);
        float light=(.36+1.35*vLed+.85*pulse+1.1*warm)*uLevel;
        vec2 bub=(bubbles(vec2(side,flow*.96),1.9)+bubbles(vec2(side,flow*1.08+40.),3.1))*fine*deep;
        vec3 glow=fluid*(.28+.72*deep)*light+pale*1.2*bub.x*light*.7+(pale+.8)*bub.y;
        glow+=pale*2.1*exp(-max(uHead-vD,0.)*2.2);
        // Acrylic pipes some of the coolant's light, brightest where the bore wall is seen edge-on.
        float lip=exp(-pow((bent-BORE)/.022,2.));
        vec3 piped=uTube*.24*light*(.25+.4*(1.-edge))+uTube*1.05*lip*light*.8;
        totalEmissiveRadiance+=mix(piped*full+pale*.1*lip*(1.-full),glow*full,bore);
        // Long clean reflections of strip lights: what makes a polished tube read as a tube.
        vec3 up=normalize((viewMatrix*vec4(.25,1.,.15,0.)).xyz+vec3(.35,0.,0.)),pu=up-dot(up,tT)*tT;pu/=max(length(pu),.001);
        float a1=dot(tS,cross(tT,normalize(tP+pu*.85))),a2=dot(tS,cross(tT,normalize(tP-pu*1.5+.2*cross(tT,tP)))),a3=dot(tS,cross(tT,normalize(tP+pu*.30))),e=fwidth(across);
        float vary=.55+.45*smoothstep(.3,.7,vn(vec2(vLen*.55,3.)));
        totalEmissiveRadiance+=mix(vec3(.85),pale,.5)*(1.+uFlash*2.)*smoothstep(.10+e,.03,abs(a1))*vary
          +be.z*(vec3(1.3)*smoothstep(.30,.05,length(be.xy-vec2(-.25,.35)))-uTube*.35*smoothstep(.45,1.,length(be.xy)))+pale*.8*smoothstep(.05+e,.02,abs(a2))*.8+pale*.75*smoothstep(.022+e,.008,abs(a3))*vary*.45;totalEmissiveRadiance*=ahead;}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=tS;')
      .replace('#include <opaque_fragment>', 'outgoingLight=min(outgoingLight,vec3(2.3));diffuseColor.a=clamp(diffuseColor.a+ahead*(.6*max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b)*wall+.5*max(min(outgoingLight.r,min(outgoingLight.g,outgoingLight.b)),0.)),0.,1.);\n#include <opaque_fragment>');
  };
  return m;
}

/* Weather on solid things: soaked and dark at the waterline with an uneven tide mark, and slick on top while it rains.
   `thin` is for paper, which lets some of the sky's light through from behind. */
export function weathered(m, thin = 0) {
  if (m.userData.weathered || !m.isMeshStandardMaterial) return m;
  m.userData.weathered = true;
  m.customProgramCacheKey = () => `weathered-${thin}`;
  m.onBeforeCompile = (p) => {
    p.uniforms.uRain = U.uRain; p.uniforms.uHorizon = U.uHorizon;
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 at4=vec4(position,1.);\n#ifdef USE_INSTANCING\nat4=instanceMatrix*at4;\n#endif\nvAt=(modelMatrix*at4).xyz;');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;uniform float uRain;uniform vec3 uHorizon;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float tide=.30+.10*sin(vAt.x*3.1+vAt.z*2.3)+.05*sin(vAt.x*9.7-vAt.z*7.9)+.03*sin(vAt.x*23.+vAt.z*19.);
        float wet=1.-smoothstep(tide*.55,tide+.06,vAt.y-(${WATER_Y.toFixed(1)}));
        float damp=uRain*.5*smoothstep(.35,.9,dot(normalize(vNormal),(viewMatrix*vec4(0.,1.,0.,0.)).xyz))*${thin ? '0.' : '1.'};
        diffuseColor.rgb*=mix(1.,.34,wet)*mix(1.,.72,damp);roughnessFactor=mix(roughnessFactor,.12,max(wet*.85,damp));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${thin ? 'totalEmissiveRadiance+=diffuseColor.rgb*(uHorizon*.55+.02);' : ''}`);
  };
  return m;
}

const wrap = `vec3 b=vec3(46.,26.,60.);vec3 q=mod(p-cameraPosition+b*.5,b)-b*.5+cameraPosition;`;
export const rainMaterial = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  vertexShader: `attribute float tip;uniform float uTime,uRain;varying float vA;
  void main(){vec3 p=position;p.y-=uTime*26.;${wrap}q.y+=tip*.75;q.x+=tip*.05;
  vec4 m=viewMatrix*vec4(q,1.);float d=-m.z;vA=tip*uRain*smoothstep(1.,6.,d)*smoothstep(30.,14.,d)*step(${WATER_Y.toFixed(1)},q.y);gl_Position=projectionMatrix*m;}`,
  fragmentShader: `varying float vA;uniform vec3 uHorizon;void main(){gl_FragColor=vec4(uHorizon*.8+vec3(.10,.11,.13),vA*.5);}`,
});
/* Petals lying on the lake. They drift slowly, ride the ripples and slide away from the cursor. */
export const petalMaterial = new THREE.ShaderMaterial({
  uniforms: U, side: THREE.DoubleSide, toneMapped: false,
  vertexShader: `attribute vec3 at,seed;uniform float uTime,uStir;uniform vec2 uPointer;uniform vec4 uRip[6];varying vec3 vN,vV;varying float vS,vT,vD;
  mat3 rx(float t){float c=cos(t),s=sin(t);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
  mat3 ry(float t){float c=cos(t),s=sin(t);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
  void main(){
    float t=uTime;vec2 b=vec2(36.,44.),p=at.xz+vec2(t*.05+sin(t*.2+seed.x*9.)*.15,t*.03);
    p=mod(p-cameraPosition.xz+b*.5,b)-b*.5+cameraPosition.xz;
    float lift=.012*sin(t*1.3+p.x*2.+p.y);
    for(int i=0;i<6;i++){float a=t-uRip[i].z,l=length(p-uRip[i].xy),w=l-a*1.5;if(a<5.)lift+=.05*sin(w*8.)*exp(-w*w*2.2)*exp(-a*.95)*uRip[i].w;}
    vec3 q=vec3(p.x,${(WATER_Y + 0.03).toFixed(3)}+lift,p.y);
    vec4 c=projectionMatrix*viewMatrix*vec4(q,1.);vec2 o=c.xy/c.w*.5+.5-uPointer;
    q.xz+=vec2(viewMatrix[0][0],viewMatrix[2][0])*o.x*exp(-dot(o,o)*55.)*step(0.,c.w)*uStir*c.w*.7;
    mat3 r=ry(seed.y*6.3+sin(t*.3+seed.x*20.)*.4)*rx(-1.5708+.12*sin(t*.9+seed.z*30.)+lift*3.);
    float s=(.10+.09*seed.z)*smoothstep(21.,15.,abs(q.z-cameraPosition.z))*smoothstep(2.4,4.,-(viewMatrix*vec4(q,1.)).z);
    vec3 e=vec3(position.x*(.75+.4*seed.x),position.yz);q+=r*e*s;
    vN=r*normal;vV=normalize(cameraPosition-q);vS=seed.y;vT=position.y+.5;vD=distance(q,cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
  fragmentShader: `varying vec3 vN,vV;varying float vS,vT,vD;uniform vec3 uHorizon,uTop;uniform float uSun,uFlash;
  void main(){vec3 n=normalize(vN);if(dot(n,vV)<0.)n=-n;
    vec3 base=mix(vec3(.80,.55,.60),mix(vec3(.88,.80,.80),vec3(.92,.89,.86),vS),smoothstep(0.,.45,vT))*(.72+.28*fract(vS*17.));
    vec3 light=(uHorizon*.75+mix(vec3(.22,.23,.27),vec3(.42,.32,.26),uSun))*(.45+.55*n.y)+uFlash*.35;
    float wet=pow(max(0.,1.-dot(n,vV)),4.);
    gl_FragColor=vec4(mix(base*light+uHorizon*wet*.35,uHorizon*.5,smoothstep(9.,24.,vD)*.6),1.);}`,
});
export const dustMaterial = new THREE.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  vertexShader: `attribute float seed;uniform float uTime,uDpr;varying float vA,vS;
  void main(){vec3 p=position+vec3(sin(uTime*.2+seed*40.),cos(uTime*.17+seed*70.)+uTime*.12,0.);${wrap}
  vec4 m=viewMatrix*vec4(q,1.);float d=-m.z;vS=clamp(abs(d-10.)/10.,0.,1.);
  gl_PointSize=uDpr*(16.+seed*26.+vS*90.*step(d,10.))/max(d,1.);
  vA=(.25+.75*seed)*mix(.75,.10,vS)*smoothstep(.8,3.,d)*smoothstep(30.,16.,d)*step(${WATER_Y.toFixed(1)},q.y);gl_Position=projectionMatrix*m;}`,
  fragmentShader: `varying float vA,vS;uniform vec3 uHorizon;void main(){float r=length(gl_PointCoord-.5)*2.;
  float a=mix(exp(-r*r*5.),smoothstep(1.,.75,r),vS);gl_FragColor=vec4(mix(vec3(1.,.62,.26),uHorizon*2.,.35),a*vA*.6*step(r,1.));}`,
});
