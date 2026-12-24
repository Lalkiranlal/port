import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor, useProgress } from '@react-three/drei';
import WorldScene from './thread/World';
import { EMAIL, GITHUB, LINKEDIN, education, experience, projects, skills } from './thread/content';
import { chapterOf, chapters, stations } from './thread/path';
import { looks, styleOf } from './thread/looks';
import { setRain, setSound, startOnGesture } from './thread/ambient';

const Out = ({ href, children, main }) => <a className={main ? 'btn main' : 'btn'} href={href} target="_blank" rel="noopener noreferrer">{children}</a>;

function CopyEmail() {
  const [state, setState] = useState('Copy email address');
  const copy = async () => {
    try { await navigator.clipboard.writeText(EMAIL); setState('Copied'); } catch { setState(EMAIL); }
    setTimeout(() => setState('Copy email address'), 2500);
  };
  return <button className="btn" onClick={copy} aria-live="polite">{state}</button>;
}

const Flow = ({ p }) => <>
  <p>{p.detail}</p>
  <h4>How a request moves through it</h4>
  <ol className="flow">{p.flow.map((f) => <li key={f}>{f}</li>)}</ol>
  <p className="tags">{p.tags.join(', ')}</p>
</>;

/* Every section, used by both the 3D journey and the plain page. */
function sections({ plain, skill, setSkill, openDetail, go }) {
  return [
    ['intro', <><h1>Kiran Lal K</h1><p className="lead">I build the whole path a request takes: the app in your hand, the backend behind it, and the AI in between.</p>
      {!plain && <p className="hint">Scroll to follow one</p>}</>],
    ['about', <><h2>Full-stack and mobile engineer</h2><p>Nearly two years in production, across multi-tenant SaaS, backend APIs, desktop tools and enterprise mobile apps. Lately, that means putting AI models inside products people rely on.</p>
      {!plain && <div className="row"><button className="btn main" onClick={() => go('project-0')}>See the projects</button><CopyEmail /></div>}</>],
    ...projects.map((p, i) => [`project-${i}`, <><h2>{p.name}</h2><p>{p.line}</p>{plain && <Flow p={p} />}
      <div className="row">{p.live && <Out main href={p.live}>Open live site</Out>}{!plain && <button className="btn" onClick={() => openDetail(i)}>How it works</button>}{p.code && <Out href={p.code}>View code</Out>}</div></>]),
    ['skills', <><h2>What it’s made of</h2>{plain
      ? <dl>{skills.map((s) => <div key={s.name}><dt>{s.name}</dt><dd>{s.value}</dd></div>)}</dl>
      : <><div className="row picks">{skills.map((s, i) => <button key={s.name} className="btn" aria-pressed={skill === i} onClick={() => setSkill(i)}>{s.name}</button>)}</div>
        <p className="skill-value" aria-live="polite">{skills[skill].value}</p></>}</>],
    ['education', <><h2>Two turns through university</h2><dl>{education.map((e) => <div key={e.title}><dt>{e.title}</dt><dd>{e.place}<br />{e.when}</dd></div>)}</dl></>],
    ...experience.map((e, i) => [`role-${i}`, <><h2>{e.title}</h2><p className="meta">{e.place}, {e.when}</p><ul>{e.bullets.map((b) => <li key={b}>{b}</li>)}</ul></>]),
    ['contact', <><h2>Send me one</h2><p>If you need an engineer for a data-heavy web platform or a mobile app that works offline, write to me.</p>
      <div className="row"><a className="btn main" href={`mailto:${EMAIL}`}>Email me</a><CopyEmail /><Out href={LINKEDIN}>LinkedIn</Out><Out href={GITHUB}>GitHub</Out></div></>],
  ];
}

function PlainPage() {
  useEffect(() => window.loader?.done(), []);
  return <main className="plain">{sections({ plain: true }).map(([id, body]) => <section key={id} id={id} style={styleOf(id)}>{body}</section>)}</main>;
}

// Roughly how many files load before the first frame, so the tube doesn't jump ahead while the list is still growing.
const FIRST_FILES = 12;

function Journey({ onFail }) {
  const progress = useRef(0), fill = useRef(), dialog = useRef(), tags = useRef([]);
  const [station, setStation] = useState('intro'), [ready, setReady] = useState(false), [opened, setOpened] = useState(false), [skill, setSkill] = useState(1);
  const [sound, setSoundOn] = useState(() => { try { return localStorage.getItem('sound') !== 'off'; } catch { return true; } }), [audible, setAudible] = useState(false), [detail, setDetail] = useState(null), [settled, setSettled] = useState(false);
  const maxDpr = Math.min(window.devicePixelRatio, 1.5), [dpr, setDpr] = useState(maxDpr);
  // Judge speed only after the first models have loaded, or loading stutter would lower the resolution.
  useEffect(() => { if (!ready) return undefined; const t = setTimeout(() => setSettled(true), 5000); return () => clearTimeout(t); }, [ready]);

  // The loader itself lives in index.html, so it shows before this script arrives.
  useEffect(() => {
    if (ready) { window.loader?.done(); return undefined; }
    const show = ({ loaded, total }) => window.loader?.set(0.3 + 0.6 * loaded / Math.max(total, FIRST_FILES));
    show(useProgress.getState());
    return useProgress.subscribe(show);
  }, [ready]);

  useEffect(() => {
    const read = () => { const h = document.documentElement.scrollHeight - innerHeight; progress.current = h > 0 ? Math.min(1, Math.max(0, scrollY / h)) : 0; if (fill.current) fill.current.style.transform = `scaleX(${progress.current})`; };
    read(); addEventListener('scroll', read, { passive: true }); addEventListener('resize', read);
    return () => { removeEventListener('scroll', read); removeEventListener('resize', read); };
  }, []);
  useEffect(() => { const s = stations.find((x) => x.id === station); if (s) setRain(s.rain); }, [station, sound]);
  useEffect(() => (sound && !audible ? startOnGesture(setAudible) : undefined), [sound, audible]);
  const toggleSound = () => { const on = !(sound && audible); setSound(on); setSoundOn(on); if (on) setAudible(true); try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch { /* private mode */ } };
  const go = useCallback((id) => scrollTo(0, stations.find((s) => s.id === id).p * (document.documentElement.scrollHeight - innerHeight)), []);
  const openDetail = (i) => { setDetail(i); dialog.current.showModal(); };
  // Between stops the last stop's colour stays on the menu line and buttons.
  const last = useRef('intro'); if (station) last.current = station;
  const accent = { '--accent': looks[last.current].accent };
  const here = station && chapterOf(station);

  return <div className={opened ? 'journey' : 'journey opening'} style={accent}>
    <div className="stage" aria-hidden="true">
      <Canvas shadows dpr={dpr} camera={{ fov: 42, near: 0.1, far: 700 }} gl={{ antialias: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', onFail)}>
        {settled && <PerformanceMonitor bounds={() => [42, 57]} flipflops={4} onDecline={() => setDpr((d) => Math.max(0.9, d - 0.25))} onIncline={() => setDpr((d) => Math.min(maxDpr, d + 0.25))} />}
        <WorldScene progress={progress} onStation={setStation} onReady={() => setReady(true)} onOpened={() => setOpened(true)} activeSkill={skill} tags={tags} />
      </Canvas>
      <div className={`labels ${station === 'skills' ? 'on' : ''}`}>{skills.map((s, i) => <span key={s.name} ref={(e) => { tags.current[i] = e; }} className={skill === i ? 'hot' : ''}><b>{s.name}</b></span>)}</div>
    </div>
    <div className="spine" />
    <header><button className="name" onClick={() => scrollTo(0, 0)}>Kiran Lal K</button>
      <button className="name" data-sound aria-pressed={sound} onClick={toggleSound}>{!sound ? 'Sound off' : audible ? 'Sound on' : 'Click for sound'}</button></header>
    <main>{sections({ skill, setSkill, openDetail, go }).map(([id, body]) => {
      const on = opened && station === id;
      return <section key={id} className={`panel ${id} ${on ? 'on' : ''}`} style={styleOf(id)} ref={(e) => { if (e) e.inert = !on; }}>{body}</section>;
    })}</main>
    <nav aria-label="Chapters"><div className="line"><i ref={fill} />
      {chapters.map((c) => <button key={c.id} style={{ left: `${stations.find((s) => s.id === c.id).p * 100}%` }} aria-current={here === c.label ? 'true' : undefined} onClick={() => go(c.id)}><span>{c.label}</span></button>)}
    </div></nav>
    <dialog ref={dialog} aria-labelledby="detail-title" onClick={(e) => { if (e.target === dialog.current) dialog.current.close(); }}>
      {detail !== null && <div><h3 id="detail-title">{projects[detail].name}</h3><Flow p={projects[detail]} /><button className="btn" onClick={() => dialog.current.close()}>Close</button></div>}
    </dialog>
  </div>;
}

const canRender = () => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
};
class Guard extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <PlainPage /> : this.props.children; }
}
export default function App() {
  const [ok, setOk] = useState(canRender);
  return <Guard>{ok ? <Journey onFail={() => setOk(false)} /> : <PlainPage />}</Guard>;
}
