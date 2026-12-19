import React, { useRef, useState, useEffect } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { ScrollControls, Scroll, useScroll, Html, Billboard } from '@react-three/drei';
import { EffectComposer, DepthOfField, Bloom, Noise } from '@react-three/postprocessing';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { ExternalLink, Globe, Smartphone, Sparkles, Code2, Copy, Check, Filter, Layers, Database, Cpu, Terminal as TerminalIcon } from 'lucide-react';
import { playHoverSound, playClickSound, playSuccessSound } from '../utils/audioFx';
import * as THREE from 'three';

const GithubIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

import bgVillageImg from '../assets/naruto_bg_village.jpg';
import mgToriiImg from '../assets/naruto_mg_torii.jpg';
import mgLeavesImg from '../assets/naruto_mg_leaves.jpg';
import mgLeafCurrentsImg from '../assets/naruto_mg_leaf_currents.jpg';
import fgHeadbandImg from '../assets/naruto_fg_headband.jpg';
import cardFoxtailImg from '../assets/naruto_card_foxtail.jpg';
import itachiStandImg from '../assets/itachi_stand_end.jpg';

// System Decode Text Effect
const DecodeText = ({ text, className, delay = 0 }) => {
  const [displayText, setDisplayText] = useState(text);
  const [hasAnimated, setHasAnimated] = useState(false);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*';

  const startDecode = () => {
    if (hasAnimated) return;
    setHasAnimated(true);
    let iterations = 0;
    const interval = setInterval(() => {
      setDisplayText(
        text.split('').map((letter, index) => {
          if (letter === ' ') return ' ';
          if (index < iterations) return text[index];
          return chars[Math.floor(Math.random() * chars.length)];
        }).join('')
      );
      if (iterations >= text.length) clearInterval(interval);
      iterations += Math.max(1, text.length / 15);
    }, 30);
  };

  return (
    <motion.span
      className={className}
      onViewportEnter={() => setTimeout(startDecode, delay)}
      viewport={{ once: true, amount: 0.25 }}
    >
      {displayText}
    </motion.span>
  );
};

// 1. Minimalist Naruto 3D Parallax Diorama (Real Atmospheric Images, Transparent, Continuous 3D Motion)
function StorybookDiorama() {
  const [villageTex, toriiTex, leavesTex, leafCurrentsTex, headbandTex, itachiStandTex] = useLoader(THREE.TextureLoader, [
    bgVillageImg,
    mgToriiImg,
    mgLeavesImg,
    mgLeafCurrentsImg,
    fgHeadbandImg,
    itachiStandImg
  ]);

  [villageTex, toriiTex, leavesTex, leafCurrentsTex, headbandTex, itachiStandTex].forEach(tex => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
  });

  // Soft radial alpha mask so every floating 3D image plane has feathered transparent edges
  const radialAlphaMap = React.useMemo(() => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.14, size / 2, size / 2, size * 0.5);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.65, '#999999');
    grad.addColorStop(1, '#000000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }, []);

  const scroll = useScroll();
  const villageRef = useRef();
  const toriiRef = useRef();
  const leafCurrentsRef = useRef();
  const headbandRef = useRef();
  const headbandMatRef = useRef();
  const leavesNearRef = useRef();
  const leafCurrentsMatRef = useRef();
  const leavesNearMatRef = useRef();
  const itachiStandRef = useRef();
  const itachiMatRef = useRef();
  const swirlAngleRef = useRef(0);

  const amberLeafColor = React.useMemo(() => new THREE.Color('#fbbf24'), []);
  const goldLeafColor = React.useMemo(() => new THREE.Color('#fcd34d'), []);
  const mangekyoRedColor = React.useMemo(() => new THREE.Color('#dc2626'), []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const o = scroll.offset;
    const scrollVel = Math.abs(scroll.delta || 0);
    swirlAngleRef.current += delta * (0.075 + scrollVel * 14);
    const endReveal = THREE.MathUtils.clamp((o - 0.89) / 0.07, 0, 1);

    if (villageRef.current) {
      villageRef.current.position.x = 8 + Math.sin(t * 0.08) * 5;
      villageRef.current.position.y = 2 + Math.cos(t * 0.07) * 3;
      villageRef.current.position.z = -105 + o * 10;
      villageRef.current.rotation.z = Math.sin(t * 0.05) * 0.015;
    }

    if (toriiRef.current) {
      toriiRef.current.position.x = -2 + Math.sin(t * 0.1) * 3;
      toriiRef.current.position.y = -2 + Math.cos(t * 0.08) * 2;
      toriiRef.current.position.z = -76 + o * 10;
      toriiRef.current.rotation.y = Math.sin(t * 0.08) * 0.05;
    }

    // Swirl leaves dynamically around on each scroll + zoom outward to 4 screen sides at the end
    if (leafCurrentsRef.current) {
      const swirl1 = swirlAngleRef.current + o * Math.PI * 3.5;
      leafCurrentsRef.current.position.x = Math.cos(swirl1) * 22 * (1 - endReveal * 0.65);
      leafCurrentsRef.current.position.y = Math.sin(swirl1) * 14 * (1 - endReveal * 0.65);
      leafCurrentsRef.current.position.z = -50 + Math.cos(t * 0.2 + o * 6) * 8 + o * 16 + endReveal * 18;
      leafCurrentsRef.current.rotation.z = swirl1 * 0.45;
      leafCurrentsRef.current.rotation.y = Math.sin(o * Math.PI * 2 + t * 0.2) * 0.25;
      const leafScale1 = 1 + endReveal * 1.65;
      leafCurrentsRef.current.scale.set(leafScale1, leafScale1, 1);
      if (leafCurrentsMatRef.current) {
        leafCurrentsMatRef.current.color.lerpColors(amberLeafColor, mangekyoRedColor, endReveal);
      }
    }

    if (headbandRef.current) {
      headbandRef.current.position.x = (24 + Math.cos(t * 0.18 + 1.2) * 5) * (1 - endReveal * 0.5);
      headbandRef.current.position.y = -2 + Math.sin(t * 0.16 + 0.4) * 4;
      // Push headband behind Itachi's throne at the end so it stays in the background
      headbandRef.current.position.z = -28 + Math.sin(t * 0.2) * 4 + o * 12 - endReveal * 30;
      headbandRef.current.rotation.y = -0.18 + Math.sin(t * 0.15) * 0.12;
      headbandRef.current.rotation.z = Math.cos(t * 0.12) * 0.05;
      if (headbandMatRef.current) {
        headbandMatRef.current.opacity = 0.45 * (1 - endReveal);
      }
      headbandRef.current.visible = endReveal < 0.99;
    }

    if (leavesNearRef.current) {
      const swirl2 = -swirlAngleRef.current * 1.25 - o * Math.PI * 4.5;
      leavesNearRef.current.position.x = Math.sin(swirl2) * 18 * (1 - endReveal * 0.7);
      leavesNearRef.current.position.y = Math.cos(swirl2) * 11 * (1 - endReveal * 0.7);
      leavesNearRef.current.position.z = 10 + Math.sin(t * 0.28 + o * 8) * 6 - o * 6 + endReveal * 14;
      leavesNearRef.current.rotation.z = swirl2 * 0.55;
      leavesNearRef.current.rotation.x = Math.cos(o * Math.PI * 2 + t * 0.25) * 0.18;
      const leafScale2 = 1 + endReveal * 2.1;
      leavesNearRef.current.scale.set(leafScale2, leafScale2, 1);
      if (leavesNearMatRef.current) {
        leavesNearMatRef.current.color.lerpColors(goldLeafColor, mangekyoRedColor, endReveal);
      }
    }

    if (itachiStandRef.current && itachiMatRef.current) {
      itachiStandRef.current.visible = endReveal > 0.01;
      itachiStandRef.current.position.x = 0;
      itachiStandRef.current.position.y = 3;
      itachiStandRef.current.position.z = -18 + endReveal * 10;
      itachiMatRef.current.opacity = endReveal * 0.9;
    }
  });

  return (
    <group>
      {/* Layer 0: Calm Moonlit Shinobi Village Mist */}
      <mesh ref={villageRef} position={[8, 2, -105]}>
        <planeGeometry args={[760, 428]} />
        <meshBasicMaterial
          map={villageTex}
          alphaMap={radialAlphaMap}
          transparent={true}
          opacity={0.44}
          depthWrite={false}
          color="#e2e8f0"
        />
      </mesh>

      {/* Layer 1: Sage Torii Gate & Lanterns in Mist */}
      <mesh ref={toriiRef} position={[-2, -2, -76]}>
        <planeGeometry args={[280, 158]} />
        <meshBasicMaterial
          map={toriiTex}
          alphaMap={radialAlphaMap}
          transparent={true}
          depthWrite={false}
          opacity={0.68}
          color="#fde68a"
        />
      </mesh>

      {/* Layer 2: Abundant Swirling Hidden Leaf Currents */}
      <mesh ref={leafCurrentsRef} position={[0, 2, -50]}>
        <planeGeometry args={[260, 146]} />
        <meshBasicMaterial
          ref={leafCurrentsMatRef}
          map={leafCurrentsTex}
          alphaMap={radialAlphaMap}
          blending={THREE.AdditiveBlending}
          transparent={true}
          depthWrite={false}
          opacity={0.42}
          color="#fbbf24"
        />
      </mesh>

      {/* Layer 3: Scratched Hidden Leaf Shinobi Headband */}
      <mesh ref={headbandRef} position={[24, -2, -28]}>
        <planeGeometry args={[86, 48]} />
        <meshBasicMaterial
          ref={headbandMatRef}
          map={headbandTex}
          alphaMap={radialAlphaMap}
          blending={THREE.AdditiveBlending}
          transparent={true}
          depthWrite={false}
          opacity={0.45}
          color="#f1f5f9"
        />
      </mesh>

      {/* Layer 4: Near Drifting Leaf Wind */}
      <mesh ref={leavesNearRef} position={[0, 0, 10]}>
        <planeGeometry args={[125, 70]} />
        <meshBasicMaterial
          ref={leavesNearMatRef}
          map={leavesTex}
          alphaMap={radialAlphaMap}
          blending={THREE.AdditiveBlending}
          transparent={true}
          depthWrite={false}
          opacity={0.28}
          color="#fcd34d"
        />
      </mesh>

      {/* Layer 5: End-of-Journey Itachi on Stone Throne (Only at the very end) */}
      <mesh ref={itachiStandRef} position={[0, 3, -18]} visible={false}>
        <planeGeometry args={[128, 72]} />
        <meshBasicMaterial
          ref={itachiMatRef}
          map={itachiStandTex}
          alphaMap={radialAlphaMap}
          blending={THREE.AdditiveBlending}
          transparent={true}
          depthWrite={false}
          opacity={0}
          color="#f8fafc"
        />
      </mesh>
    </group>
  );
}

// 2. The 3D Camera Controller (6 Deterministic Sequential Anchors)
function CameraController() {
  const scroll = useScroll();
  const vec = new THREE.Vector3();
  const currentLookAt = new THREE.Vector3(0, 0, -80);

  const {
    pIntro, pProjects, pSkills, pAbout, pExperience, pContact,
    tIntro, tProjects, tSkills, tAbout, tExperience, tContact
  } = React.useMemo(() => ({
    pIntro: new THREE.Vector3(-2, 2, 42),
    pProjects: new THREE.Vector3(14, 1, 10),
    pSkills: new THREE.Vector3(-14, 6, -5),
    pAbout: new THREE.Vector3(2, -6, -24),
    pExperience: new THREE.Vector3(4, 2, -32),
    pContact: new THREE.Vector3(0, 8, 58),

    tIntro: new THREE.Vector3(0, 0, -10),
    tProjects: new THREE.Vector3(-2, 2, -15),
    tSkills: new THREE.Vector3(2, -2, -25),
    tAbout: new THREE.Vector3(0, 6, -45),
    tExperience: new THREE.Vector3(0, -1, -68),
    tContact: new THREE.Vector3(0, 0, -30)
  }), []);

  useFrame((state) => {
    const offset = scroll.offset;
    const targetLookAt = new THREE.Vector3();

    // Exact mapping of pause phases and transitions
    // Intro
    if (offset < 0.08) {
      vec.copy(pIntro);
      targetLookAt.copy(tIntro);
    }
    // Intro -> Projects
    else if (offset < 0.16) {
      const t = (offset - 0.08) / 0.08;
      vec.lerpVectors(pIntro, pProjects, t);
      targetLookAt.lerpVectors(tIntro, tProjects, t);
    }
    // Projects Lock (0.16 -> 0.38 while cards slide right-to-left)
    else if (offset < 0.38) {
      vec.copy(pProjects);
      targetLookAt.copy(tProjects);
    }
    // Projects -> Skills
    else if (offset < 0.46) {
      const t = (offset - 0.38) / 0.08;
      vec.lerpVectors(pProjects, pSkills, t);
      targetLookAt.lerpVectors(tProjects, tSkills, t);
    }
    // Skills Lock (Center: 0.48)
    else if (offset < 0.54) {
      vec.copy(pSkills);
      targetLookAt.copy(tSkills);
    }
    // Skills -> About
    else if (offset < 0.60) {
      const t = (offset - 0.54) / 0.06;
      vec.lerpVectors(pSkills, pAbout, t);
      targetLookAt.lerpVectors(tSkills, tAbout, t);
    }
    // About Lock (Center: 0.62)
    else if (offset < 0.68) {
      vec.copy(pAbout);
      targetLookAt.copy(tAbout);
    }
    // About -> Experience
    else if (offset < 0.74) {
      const t = (offset - 0.68) / 0.06;
      vec.lerpVectors(pAbout, pExperience, t);
      targetLookAt.lerpVectors(tAbout, tExperience, t);
    }
    // Experience Lock (0.74 -> 0.87 while cards slide right-to-left)
    else if (offset < 0.87) {
      vec.copy(pExperience);
      targetLookAt.copy(tExperience);
    }
    // Experience -> Contact
    else if (offset < 0.93) {
      const t = (offset - 0.87) / 0.06;
      vec.lerpVectors(pExperience, pContact, t);
      targetLookAt.lerpVectors(tExperience, tContact, t);
    }
    // Contact Lock
    else {
      vec.copy(pContact);
      targetLookAt.copy(tContact);
    }

    state.camera.position.lerp(vec, 0.05);
    currentLookAt.lerp(targetLookAt, 0.05);
    state.camera.lookAt(currentLookAt);
  });
  return null;
}

function NavListener() {
  const scroll = useScroll();
  const lastDispatchedOffset = useRef(-1);

  useEffect(() => {
    const handleNavClick = (e) => {
      if (scroll && scroll.el) {
        const maxScroll = scroll.el.scrollHeight - scroll.el.clientHeight;
        const targetScroll = maxScroll * e.detail.offset;
        scroll.el.scrollTo({ top: targetScroll, behavior: 'smooth' });
      }
    };
    window.addEventListener('nav-click', handleNavClick);
    return () => window.removeEventListener('nav-click', handleNavClick);
  }, [scroll]);

  // Dispatch scroll-update only when offset changes meaningfully
  useFrame(() => {
    if (scroll && Math.abs(scroll.offset - lastDispatchedOffset.current) > 0.008) {
      lastDispatchedOffset.current = scroll.offset;
      window.dispatchEvent(new CustomEvent('scroll-update', { detail: { offset: scroll.offset } }));
    }
  });

  return null;
}

// Pins a section vertically across [startOffset, endOffset] and slides its track right-to-left on scroll
function ScrollSlideSync({ sectionRef, trackRef, startOffset, endOffset, itemCount, onIndexChange }) {
  const scroll = useScroll();
  const lastIdx = useRef(0);

  useFrame(() => {
    if (!scroll) return;
    const o = scroll.offset;
    const clampedO = THREE.MathUtils.clamp(o, startOffset, endOffset);

    if (sectionRef.current) {
      const pinVh = (clampedO - startOffset) * 1100;
      sectionRef.current.style.transform = `translate3d(0, ${pinVh}vh, 0)`;
    }

    const span = Math.max(0.0001, endOffset - startOffset);
    const progress = THREE.MathUtils.clamp((o - startOffset) / span, 0, 1);

    if (trackRef.current) {
      const children = trackRef.current.children;
      const itemWidth = children.length > 0 ? children[0].offsetWidth : 0;
      const floatIndex = progress * Math.max(0, itemCount - 1);
      const shiftPx = floatIndex * itemWidth;
      trackRef.current.style.transform = `translate3d(-${shiftPx.toFixed(2)}px, 0, 0)`;

      for (let i = 0; i < children.length; i++) {
        const dist = Math.abs(i - floatIndex);
        const focus = THREE.MathUtils.clamp(1 - dist, 0, 1);
        const scale = 0.74 + focus * 0.26;
        const opacity = 0.38 + focus * 0.62;
        children[i].style.transform = `scale(${scale.toFixed(4)})`;
        children[i].style.opacity = opacity.toFixed(3);
      }
    }

    if (itemCount > 1 && onIndexChange) {
      const idx = Math.min(itemCount - 1, Math.round(progress * (itemCount - 1)));
      if (idx !== lastIdx.current) {
        lastIdx.current = idx;
        onIndexChange(idx);
      }
    }
  });

  return null;
}

function Overlays({ isMobile }) {
  const [projectFilter, setProjectFilter] = useState('all');
  const [projectIndex, setProjectIndex] = useState(0);
  const [expIndex, setExpIndex] = useState(0);
  const [emailCopied, setEmailCopied] = useState(false);

  const projectsSectionRef = useRef(null);
  const projectsTrackRef = useRef(null);
  const expSectionRef = useRef(null);
  const expTrackRef = useRef(null);

  const scrollToSlide = (startOffset, endOffset, idx, count) => {
    const t = count > 1 ? idx / (count - 1) : 0;
    const targetOffset = startOffset + t * (endOffset - startOffset);
    window.dispatchEvent(new CustomEvent('nav-click', { detail: { offset: targetOffset } }));
  };

  const handleCopyEmail = (e) => {
    e.preventDefault();
    navigator.clipboard.writeText('kiranlalk123@gmail.com');
    setEmailCopied(true);
    playSuccessSound();
    setTimeout(() => setEmailCopied(false), 2500);
  };

  const sections = [
    // 0: Mission Briefing (Hero)
    { offset: 0.0, align: isMobile ? 'center' : 'flex-start', textAlign: isMobile ? 'center' : 'left' },
    // 1: Deployed Systems (Vercel & Mobile Matrix) — centered & pinned 0.16 -> 0.38
    { offset: 0.16, align: 'center', textAlign: 'center' },
    // 2: Engineering Matrix (Skills)
    { offset: 0.48, align: 'center', textAlign: 'center' }, 
    // 3: Academic Foundations (Origins)
    { offset: 0.62, align: isMobile ? 'center' : 'flex-start', textAlign: isMobile ? 'center' : 'left' }, 
    // 4: Field Operations (Experience Chronology) — centered & pinned 0.74 -> 0.87
    { offset: 0.74, align: 'center', textAlign: 'center' }, 
    // 5: Quantum Link (Contact)
    { offset: 0.95, align: 'center', textAlign: 'center' }, 
  ];

  const portfolioProjects = [
    {
      id: "briefready",
      type: "vercel",
      title: "BriefReady — AI Scope Verification & SOW Workbench",
      category: "8-Provider LLM Failover • Multimodal OCR • Client Sign-Off SaaS",
      pipeline: "Client Brief / PDF ➔ Gemini Vision OCR ➔ 8-Provider LLM Failover ➔ Zero-Assumption SOW (.docx/.pdf)",
      desc: "Full-stack AI scope-auditing SaaS built with Next.js 16, React 19, Tailwind CSS v4, Express + TypeScript, Firebase Auth, and Cloud Firestore. Features an 8-provider LLM failover engine with multi-key rotation, SHA-256 caching, verbatim quote verification, and one-click SOW generation.",
      tags: ["Next.js 16", "React 19", "TypeScript", "Express", "Firebase", "Vercel"],
      liveUrl: "https://brief-ready-frontend.vercel.app",
      githubUrl: "https://github.com/Lalkiranlal/BriefReady-Frontend",
      isLive: true,
      stats: "8-Provider LLM Failover • Deployed on Vercel"
    },
    {
      id: "perform360",
      type: "mobile",
      title: "Perform360 — Enterprise 360° Feedback Platform (Quantbox)",
      category: "Multi-Tenant SaaS • RS256/HS256 JWT • OpenAI Governance Layer",
      pipeline: "Next.js 14 + Recharts ➔ FastAPI + SQLAlchemy 2.0 ➔ PostgreSQL 16 + Redis ➔ OpenTelemetry & Sentry",
      desc: "Led full-stack architecture and delivery (247 commits) of a multi-tenant 360° evaluation SaaS with SuperAdmin entitlements, single-use refresh token rotation, Redis sliding-window rate limiting, M1/M2 weighted scoring, rater anonymity masking, and an OpenAI-backed coaching & guardrail layer.",
      tags: ["Next.js 14", "FastAPI", "PostgreSQL 16", "Redis", "OpenAI", "OpenTelemetry"],
      isLive: false,
      stats: "247 Commits • 200-User Locust Load Tested"
    },
    {
      id: "winops-ai",
      type: "mobile",
      title: "WinOps AI — Full-Stack Hybrid RAG Assistant",
      category: "ChromaDB Dense Vectors + BM25 RRF • Local Ollama Serving",
      pipeline: "Docs Ingestion ➔ nomic-embed-text + BM25 ➔ RRF Fusion ➔ Ollama (qwen2.5:7b) SSE Stream",
      desc: "End-to-end AI troubleshooting platform using an async FastAPI backend, React + TypeScript chat UI, PostgreSQL/SQLite, and Docker Compose. Fuses ChromaDB dense embeddings and BM25 lexical search via Reciprocal Rank Fusion with inline citations, JWT + RBAC, and PII/secret scanning.",
      tags: ["FastAPI", "React", "Ollama", "ChromaDB", "BM25 + RRF", "Docker"],
      isLive: false,
      stats: "Hybrid RAG (BM25 + Vector) • SSE Streaming"
    },
    {
      id: "macfilebridge",
      type: "vercel",
      title: "MacFileBridge — macOS Transfer Studio & Hybrid Bridge",
      category: "Electron Desktop Studio • USB/ADB Polling • Hybrid Vercel Bridge",
      pipeline: "macOS /Volumes & ADB ➔ Node.js + Express Daemon ➔ WebSocket Telemetry ➔ Vercel Hybrid CORS Bridge",
      desc: "Cross-device desktop studio packaged with Electron (.dmg, custom macfilebridge:// protocol) and a Node.js + Express local daemon featuring USB/ADB device polling, real-time WebSocket speed/ETA telemetry, QR Wireless AirBridge, and a hybrid Vercel-to-local-daemon bridge.",
      tags: ["Electron", "Node.js", "Express", "WebSockets", "ADB", "Vercel"],
      liveUrl: "https://mac-file-bridge.vercel.app",
      githubUrl: "https://github.com/Lalkiranlal/MacFileBridge",
      isLive: true,
      stats: "Electron .dmg + QR AirBridge • Deployed on Vercel"
    },
    {
      id: "cloudnet-ices",
      type: "mobile",
      title: "CloudNet ICES — Cloud Email Security & Forensics",
      category: "Zero-Shot BEC Detection • Quishing QR Decode • Gmail Remediation",
      pipeline: "Gmail API / EML ➔ FastAPI + AsyncPG ➔ Gemini AI + SPF/DKIM/DMARC ➔ Neon PostgreSQL",
      desc: "Full-stack email threat platform engineered with FastAPI, Neon PostgreSQL, React + TypeScript, and Gemini AI for zero-shot BEC/impersonation detection, optical QR-code (quishing) decoding, RFC SPF/DKIM/DMARC hop inspection, and non-destructive Gmail API remediation.",
      tags: ["FastAPI", "AsyncPG", "PostgreSQL", "React", "Gemini AI"],
      githubUrl: "https://github.com/Lalkiranlal/ICES-Backend",
      isLive: false,
      stats: "Zero-Shot BEC & Quishing • Gmail API Remediation"
    },
    {
      id: "job-hunter",
      type: "vercel",
      title: "Job Hunter — Global AI Job Aggregator",
      category: "Python/Flask + React • Multi-Source Scraping & 72h Filtering",
      pipeline: "python-jobspy + BeautifulSoup ➔ 72h Freshness Filter ➔ Flask API ➔ React UI on Vercel",
      desc: "Full-stack global job aggregator built with Python/Flask and React using BeautifulSoup and python-jobspy with automated 72-hour freshness filtering and streamlined application tracking.",
      tags: ["Python", "Flask", "React", "BeautifulSoup", "python-jobspy", "Vercel"],
      liveUrl: "https://job-hunter-one-swart.vercel.app",
      githubUrl: "https://github.com/Lalkiranlal/JOB-HUNTER",
      isLive: true,
      stats: "72h Real-Time Aggregation • Deployed on Vercel"
    },
    {
      id: "rapidor",
      type: "mobile",
      title: "Rapidor & Enterprise Mobile Suite",
      category: "1,150+ Commits • Offline-First B2B Sync • ONDC & POS Systems",
      pipeline: "Offline Orders ➔ ObjectBox V1/V2 Mappers ➔ Circuit Breaker & Backoff ➔ ERP / WebSocket Sync",
      desc: "Modular multi-package Flutter monorepo (phoenix-app2) powering B2B commerce, ONDC PlaceOrder, Kada POS, HospitalEase, and Ezy Reports. Features V2 batch sync with circuit breakers, HTTP 429/207/409 handling, encrypted diagnostic exports, and WebSocket/FCM updates.",
      tags: ["Flutter", "Dart", "ObjectBox", "Circuit Breakers", "ONDC", "WebSockets"],
      githubUrl: "https://github.com/Lalkiranlal",
      isLive: false,
      stats: "1,150+ Commits • Offline-First & Self-Healing Sync"
    }
  ];

  const filteredProjects = portfolioProjects.filter(p => {
    if (projectFilter === 'all') return true;
    if (projectFilter === 'vercel') return p.type === 'vercel';
    if (projectFilter === 'mobile') return p.type === 'mobile';
    return true;
  });

  const safeProjectIndex = Math.min(projectIndex, Math.max(0, filteredProjects.length - 1));
  const activeProject = filteredProjects[safeProjectIndex];

  const fieldExperiences = [
    {
      title: 'Junior Software Engineer',
      badge: 'May 2024 – Present',
      company: 'AcelrTech (Rapidor)',
      bullets: [
        'Contributed 1,150+ commits across a modular multi-package Flutter monorepo (phoenix-app2 & core SDKs) powering B2B commerce and field sales automation.',
        'Engineered V2 batch order and invoice sync pipelines with circuit breakers, exponential backoff, self-healing sync states, and cancellation dependency barriers.',
        'Built resilient API handling for HTTP 429 (Retry-After), HTTP 207 multi-status partial failures, and HTTP 409 conflicts, plus ObjectBox schema mappers and WebSocket/FCM updates.',
        'Improved UI rendering performance and Android/iOS build stability using AI-supported coding workflows for root-cause debugging, refactoring, and test authoring.'
      ],
      tags: ['Flutter', 'Dart', 'ObjectBox', 'Circuit Breakers', 'WebSockets', 'AI Workflows']
    },
    {
      title: 'Software Developer Intern',
      badge: 'Mar 2024 – May 2024',
      company: 'AcelrTech (Rapidor)',
      bullets: [
        'Contributed to production Flutter applications used by enterprise sales teams across Android and iOS.',
        'Triaged and resolved 200+ issues across UI rendering, REST API integration, state management, and mobile release builds.'
      ],
      tags: ['Flutter', 'Dart', 'REST APIs', 'Android', 'iOS']
    },
    {
      title: 'React Native Application Development Intern',
      badge: '90 Days',
      company: 'Woxro Technology Solutions Pvt. Ltd.',
      bullets: [
        'Built cross-platform mobile components using React Native and JavaScript, translating UI/UX wireframes into responsive layouts.',
        'Collaborated on frontend debugging, API integration, and standard Android/iOS build configurations.'
      ],
      tags: ['React Native', 'JavaScript', 'Android', 'iOS']
    }
  ];

  const activeExperience = fieldExperiences[expIndex];

  const getContainerStyle = (index) => ({
    position: 'absolute',
    top: `${sections[index].offset * 1100}vh`,
    left: 0,
    width: '100vw',
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: sections[index].align,
    padding: isMobile ? '0 4vw' : '0 8vw',
    zIndex: 10,
    pointerEvents: 'none',
    textAlign: sections[index].textAlign,
  });

  const variantsLeft = {
    hidden: { opacity: 0, x: -50 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.8, staggerChildren: 0.15 } },
  };

  const variantsRight = {
    hidden: { opacity: 0, x: 50 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.8, staggerChildren: 0.15 } },
  };

  const variantsCenter = {
    hidden: { opacity: 0, y: 50 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.8, staggerChildren: 0.15 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

  return (
    <>
      <ScrollSlideSync
        sectionRef={projectsSectionRef}
        trackRef={projectsTrackRef}
        startOffset={0.16}
        endOffset={0.38}
        itemCount={filteredProjects.length}
        onIndexChange={setProjectIndex}
      />
      <ScrollSlideSync
        sectionRef={expSectionRef}
        trackRef={expTrackRef}
        startOffset={0.74}
        endOffset={0.87}
        itemCount={fieldExperiences.length}
        onIndexChange={setExpIndex}
      />
      <Scroll html style={{ width: '100vw' }}>
      {/* 1. Mission Briefing (Hero) */}
      <motion.div className="system-section" style={getContainerStyle(0)} variants={variantsLeft} initial="hidden" whileInView="visible" viewport={{ once: false, amount: 0.3 }}>
        <div style={{ maxWidth: '720px' }}>
          <motion.h1 className="system-header" variants={itemVariants}><DecodeText text="Kiran Lal K" /></motion.h1>

          <motion.div className="system-content-block" style={{ pointerEvents: 'auto' }} variants={itemVariants}>
            <h2 className="system-title"><DecodeText text="Full-Stack & Mobile Software Engineer" delay={100} /></h2>
            <div className="system-subtitle"><DecodeText text="AI Model Integration · Multi-Tenant SaaS · Offline-First Mobile" delay={200} /></div>
            <p className="system-body">
              Full-Stack and Mobile Software Engineer with nearly 2 years of production experience architecting multi-tenant SaaS platforms, backend APIs, desktop bridges, and enterprise mobile applications using Next.js, React, TypeScript, Python (FastAPI/Flask), Node.js (Express), and Flutter. Experienced in practical AI model integration—multi-provider LLM orchestration, Hybrid RAG, Ollama, ChromaDB, prompt-injection guardrails, PII redaction, and MCP—alongside distributed tracing, CI/CD, and offline-first sync architectures.
            </p>

            <div style={{ display: 'flex', gap: '12px', marginTop: '1.5rem', flexWrap: 'wrap' }}>
              <a
                href="#projects"
                onClick={() => {
                  playClickSound();
                  window.dispatchEvent(new CustomEvent('nav-click', { detail: { offset: 0.16 } }));
                }}
                className="btn-vercel-live"
                onMouseEnter={playHoverSound}
              >
                <Sparkles size={14} />
                <span>Explore Deployed Matrix</span>
              </a>
              <button
                onClick={handleCopyEmail}
                className="btn-github-code"
                onMouseEnter={playHoverSound}
                style={{ cursor: 'pointer' }}
              >
                {emailCopied ? <Check size={14} color="#fbbf24" /> : <Copy size={14} />}
                <span>{emailCopied ? "kiranlalk123@gmail.com Copied!" : "Quick Copy Email"}</span>
              </button>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* 2. Deployed Systems Matrix (Vercel & Mobile) */}
      <motion.div ref={projectsSectionRef} className="system-section" style={getContainerStyle(1)} variants={variantsCenter} initial="hidden" whileInView="visible" viewport={{ once: false, amount: 0.2 }}>
        <div style={{ maxWidth: '820px', width: '100%' }}>
          <motion.div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '16px', flexWrap: 'wrap', marginBottom: '1rem' }} variants={itemVariants}>
            <h1 className="system-header" style={{ margin: 0, textAlign: 'center' }}><DecodeText text="Deployed Matrix" /></h1>
          </motion.div>

          {/* Interactive Project Filter Tabs */}
          <div className="project-filter-bar" style={{ pointerEvents: 'auto', justifyContent: 'center' }}>
            <button
              className={`filter-tab-btn ${projectFilter === 'all' ? 'active' : ''}`}
              onClick={() => { playClickSound(); setProjectFilter('all'); setProjectIndex(0); scrollToSlide(0.16, 0.38, 0, portfolioProjects.length); }}
              onMouseEnter={playHoverSound}
            >
              ALL PLATFORMS ({portfolioProjects.length})
            </button>
            <button
              className={`filter-tab-btn ${projectFilter === 'vercel' ? 'active' : ''}`}
              onClick={() => { playClickSound(); setProjectFilter('vercel'); setProjectIndex(0); scrollToSlide(0.16, 0.38, 0, 3); }}
              onMouseEnter={playHoverSound}
            >
              VERCEL HOSTED (3)
            </button>
            <button
              className={`filter-tab-btn ${projectFilter === 'mobile' ? 'active' : ''}`}
              onClick={() => { playClickSound(); setProjectFilter('mobile'); setProjectIndex(0); scrollToSlide(0.16, 0.38, 0, 4); }}
              onMouseEnter={playHoverSound}
            >
              AI, SAAS & MOBILE (4)
            </button>
          </div>

          <div className="projects-scroll-box">
            <div ref={projectsTrackRef} className="slide-track">
              {filteredProjects.map((proj) => (
                <div key={proj.id} className="slide-item">
                  <div
                    className="project-card-cyber"
                    style={{ textAlign: 'left' }}
                    onMouseEnter={playHoverSound}
                  >
                    <div className="project-card-header">
                      <h3 style={{ margin: 0, fontFamily: 'var(--font-heading)', fontSize: 'var(--text-xl)', fontWeight: 700, letterSpacing: '0.04em', lineHeight: 1.25, color: '#ffffff' }}>
                        {proj.title}
                      </h3>
                      {proj.isLive ? (
                        <div className="project-live-indicator">
                          <span className="pulse-dot" />
                          <span>LIVE ON VERCEL EDGE</span>
                        </div>
                      ) : (
                        <div className="project-sfa-indicator">
                          <Smartphone size={12} />
                          <span>ENTERPRISE / SAAS</span>
                        </div>
                      )}
                    </div>

                    <div className="system-subtitle" style={{ margin: '0.2rem 0 0.5rem 0', color: 'var(--color-sys-blue)' }}>
                      {proj.category}
                    </div>

                    {/* Architecture Pipeline Pill */}
                    <div className="pipeline-flow-box">
                      <span style={{ color: '#fbbf24', fontWeight: 600 }}>DATA FLOW: </span>
                      <span>{proj.pipeline}</span>
                    </div>

                    <p className="system-body" style={{ fontSize: '0.92rem', margin: '0.6rem 0', lineHeight: 1.5 }}>
                      {proj.desc}
                    </p>

                    <div className="project-stat-badge">
                      <span>✦ {proj.stats}</span>
                    </div>

                    <div className="project-tech-tags">
                      {proj.tags.map((tag) => (
                        <span key={tag} className="tech-tag">#{tag}</span>
                      ))}
                    </div>

                    <div className="project-action-bar">
                      {proj.liveUrl && (
                        <a 
                          href={proj.liveUrl} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="btn-vercel-live"
                          onClick={playClickSound}
                          onMouseEnter={playHoverSound}
                        >
                          <Globe size={14} />
                          <span>Launch Live Platform</span>
                          <ExternalLink size={12} />
                        </a>
                      )}
                      {proj.githubUrl && (
                        <a 
                          href={proj.githubUrl} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="btn-github-code"
                          onClick={playClickSound}
                          onMouseEnter={playHoverSound}
                        >
                          <GithubIcon size={14} />
                          <span>Inspect Repository</span>
                          <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {filteredProjects.length > 1 && (
            <div className="deck-pager-bar" style={{ justifyContent: 'center' }}>
              <button
                className="deck-pager-btn"
                onClick={() => {
                  playClickSound();
                  const next = (safeProjectIndex - 1 + filteredProjects.length) % filteredProjects.length;
                  scrollToSlide(0.16, 0.38, next, filteredProjects.length);
                }}
              >
                ‹ Prev
              </button>
              <span className="deck-pager-count">
                {String(safeProjectIndex + 1).padStart(2, '0')} / {String(filteredProjects.length).padStart(2, '0')}
              </span>
              <button
                className="deck-pager-btn"
                onClick={() => {
                  playClickSound();
                  const next = (safeProjectIndex + 1) % filteredProjects.length;
                  scrollToSlide(0.16, 0.38, next, filteredProjects.length);
                }}
              >
                Next ›
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* 3. Engineering Matrix (Skills) */}
      <motion.div className="system-section" style={{ ...getContainerStyle(2), alignItems: 'center' }} variants={variantsCenter} initial="hidden" whileInView="visible" viewport={{ once: false, amount: 0.3 }}>
        <motion.h1 className="system-header" style={{ textAlign: 'center' }} variants={itemVariants}><DecodeText text="Engineering Matrix" /></motion.h1>
        <motion.div className="system-content-block" style={{ pointerEvents: 'auto', width: '100%', maxWidth: '980px', borderLeft: 'none', background: 'transparent', padding: isMobile ? '8px' : '16px', border: 'none' }} variants={itemVariants}>
          <div className="skills-grid">
            <div className="skill-item-card" onMouseEnter={playHoverSound}>
              <div className="skill-card-top">
                <Code2 size={18} color="var(--color-sys-blue)" />
                <span className="skill-label">Languages & Core</span>
              </div>
              <span className="skill-value">TypeScript, JavaScript, Python, Dart, Swift, Java, SQL</span>
              <div className="skill-level-bar"><div className="skill-level-fill" style={{ width: '95%' }} /></div>
            </div>

            <div className="skill-item-card" onMouseEnter={playHoverSound}>
              <div className="skill-card-top">
                <Sparkles size={18} color="var(--color-sys-blue)" />
                <span className="skill-label">AI & LLM Integration</span>
              </div>
              <span className="skill-value">OpenAI SDK, Multi-Provider Failover (Gemini, Groq, OpenRouter, DeepSeek), Hybrid RAG (ChromaDB + BM25 + RRF), Ollama, OCR, PII Guardrails, MCP</span>
              <div className="skill-level-bar"><div className="skill-level-fill" style={{ width: '93%' }} /></div>
            </div>

            <div className="skill-item-card" onMouseEnter={playHoverSound}>
              <div className="skill-card-top">
                <Smartphone size={18} color="var(--color-sys-blue)" />
                <span className="skill-label">Frontend, Mobile & Desktop</span>
              </div>
              <span className="skill-value">Next.js 14/16, React 18/19, Tailwind CSS, Flutter, React Native, Electron, Vite, Riverpod, Zod</span>
              <div className="skill-level-bar"><div className="skill-level-fill" style={{ width: '96%' }} /></div>
            </div>

            <div className="skill-item-card" onMouseEnter={playHoverSound}>
              <div className="skill-card-top">
                <Globe size={18} color="var(--color-sys-blue)" />
                <span className="skill-label">Backend & Security</span>
              </div>
              <span className="skill-value">FastAPI, Node.js, Express.js, Flask, SQLAlchemy 2.0, Alembic, WebSockets, SSE, RS256/HS256 JWT, RBAC, Multi-Tenancy</span>
              <div className="skill-level-bar"><div className="skill-level-fill" style={{ width: '92%' }} /></div>
            </div>

            <div className="skill-item-card" onMouseEnter={playHoverSound}>
              <div className="skill-card-top">
                <Database size={18} color="var(--color-sys-blue)" />
                <span className="skill-label">Databases & Cloud</span>
              </div>
              <span className="skill-value">PostgreSQL 16 (Psycopg/AsyncPG), Redis 7, ChromaDB, SQLite, Cloud Firestore, Firebase, Supabase, ObjectBox, AWS, Vercel</span>
              <div className="skill-level-bar"><div className="skill-level-fill" style={{ width: '91%' }} /></div>
            </div>

            <div className="skill-item-card" onMouseEnter={playHoverSound}>
              <div className="skill-card-top">
                <Cpu size={18} color="var(--color-sys-blue)" />
                <span className="skill-label">Reliability, Observability & CI</span>
              </div>
              <span className="skill-value">Docker Compose, GitHub Actions CI, OpenTelemetry, Sentry OTLP, Pytest, Vitest, Locust, Circuit Breakers, Offline-First Sync</span>
              <div className="skill-level-bar"><div className="skill-level-fill" style={{ width: '90%' }} /></div>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* 4. Academic Foundations (Origins) */}
      <motion.div className="system-section" style={getContainerStyle(3)} variants={variantsLeft} initial="hidden" whileInView="visible" viewport={{ once: false, amount: 0.3 }}>
        <div style={{ maxWidth: '780px', width: '100%' }}>
          <motion.h1 className="system-header" variants={itemVariants}><DecodeText text="Academic Foundations" /></motion.h1>
          <div className="experience-deck" style={{ pointerEvents: 'auto' }}>
            <motion.div className="experience-card" variants={itemVariants} onMouseEnter={playHoverSound}>
              <div className="exp-card-header">
                <h3 className="exp-title">Master's in Mobile Application Development</h3>
                <span className="exp-badge">2022 – 2024</span>
              </div>
              <div className="exp-company">Cochin University of Science and Technology (CUSAT)</div>
              <p className="exp-desc">
                Specialized in Advanced Mobile Architecture, Cross-Platform Frameworks, Distributed Systems, and Cloud-Native Database Design.
              </p>
            </motion.div>

            <motion.div className="experience-card" variants={itemVariants} onMouseEnter={playHoverSound}>
              <div className="exp-card-header">
                <h3 className="exp-title">Bachelor's in Computer Science</h3>
                <span className="exp-badge">2019 – 2022</span>
              </div>
              <div className="exp-company">University of Calicut</div>
              <p className="exp-desc">
                Rigorous foundations in Data Structures & Algorithms, Object-Oriented Software Engineering, Database Management Systems, and Network Protocols.
              </p>
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* 5. Field Operations (Experience Chronology) */}
      <motion.div ref={expSectionRef} className="system-section" style={getContainerStyle(4)} variants={variantsCenter} initial="hidden" whileInView="visible" viewport={{ once: false, amount: 0.3 }}>
        <div style={{ maxWidth: '820px', width: '100%' }}>
          <motion.h1 className="system-header" style={{ textAlign: 'center' }} variants={itemVariants}><DecodeText text="Field Operations" /></motion.h1>

          <div className="experience-deck" style={{ pointerEvents: 'auto' }}>
            <div ref={expTrackRef} className="slide-track">
              {fieldExperiences.map((exp) => (
                <div key={exp.title} className="slide-item">
                  <div
                    className="experience-card"
                    onMouseEnter={playHoverSound}
                  >
                    <div className="exp-card-header">
                      <h3 className="exp-title">{exp.title}</h3>
                      <span className="exp-badge">{exp.badge}</span>
                    </div>
                    <div className="exp-company">{exp.company}</div>
                    <ul className="exp-bullet-list">
                      {exp.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                    <div className="exp-tags-row">
                      {exp.tags.map((tag) => (
                        <span key={tag} className="tech-tag">#{tag}</span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="deck-pager-bar" style={{ justifyContent: 'center' }}>
            <button
              className="deck-pager-btn"
              onClick={() => {
                playClickSound();
                const next = (expIndex - 1 + fieldExperiences.length) % fieldExperiences.length;
                scrollToSlide(0.74, 0.87, next, fieldExperiences.length);
              }}
            >
              ‹ Prev
            </button>
            <span className="deck-pager-count">
              {String(expIndex + 1).padStart(2, '0')} / {String(fieldExperiences.length).padStart(2, '0')}
            </span>
            <button
              className="deck-pager-btn"
              onClick={() => {
                playClickSound();
                const next = (expIndex + 1) % fieldExperiences.length;
                scrollToSlide(0.74, 0.87, next, fieldExperiences.length);
              }}
            >
              Next ›
            </button>
          </div>
        </div>
      </motion.div>

      {/* 6. Quantum Link (Contact) */}
      <motion.div className="system-section" style={{ ...getContainerStyle(5), alignItems: 'center' }} variants={variantsCenter} initial="hidden" whileInView="visible" viewport={{ once: false, amount: 0.8 }}>
        <motion.h1 className="system-header" style={{ textAlign: 'center' }} variants={itemVariants}><DecodeText text="Quantum Link" /></motion.h1>
        <motion.div className="system-content-block" style={{ pointerEvents: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px', borderLeft: 'none', background: 'rgba(10, 12, 20, 0.68)', padding: isMobile ? '24px 20px' : '40px 60px', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.08)', backdropFilter: 'blur(18px)', maxWidth: '720px' }} variants={itemVariants}>
          <p className="system-body" style={{ textAlign: 'center', margin: 0 }}>
            Looking for a proven engineer to build data-intensive web platforms on Vercel or resilient offline-first mobile applications? Let's initialize a direct connection.
          </p>

          <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '16px', width: '100%', justifyContent: 'center' }}>
            <button
              onClick={handleCopyEmail}
              className="sys-btn"
              onMouseEnter={playHoverSound}
              style={{ cursor: 'pointer' }}
            >
              {emailCopied ? <Check size={16} color="#fbbf24" /> : <Copy size={16} />}
              <span>{emailCopied ? "kiranlalk123@gmail.com Copied!" : "Copy Email Address"}</span>
            </button>
            <a
              href="mailto:kiranlalk123@gmail.com"
              className="sys-btn"
              onClick={playClickSound}
              onMouseEnter={playHoverSound}
            >
              <span>Transmit Direct Email</span>
              <ExternalLink size={16} />
            </a>
          </div>

          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '8px' }}>
            <a
              href="https://linkedin.com/in/kiranlalk"
              target="_blank"
              rel="noreferrer"
              className="btn-github-code"
              onClick={playClickSound}
              onMouseEnter={playHoverSound}
            >
              <span>LinkedIn Profile</span>
              <ExternalLink size={14} />
            </a>
            <a
              href="https://github.com/Lalkiranlal"
              target="_blank"
              rel="noreferrer"
              className="btn-github-code"
              onClick={playClickSound}
              onMouseEnter={playHoverSound}
            >
              <GithubIcon size={16} />
              <span>GitHub Repositories</span>
              <ExternalLink size={14} />
            </a>
          </div>
        </motion.div>
      </motion.div>
    </Scroll>
    </>
  );
}

export default function DeveloperRoomScene({ isMobile }) {
  return (
    <>
      <color attach="background" args={['#050507']} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[18, 22, 24]} intensity={2.2} color="#fde68a" />
      <pointLight position={[-18, -10, 18]} intensity={1.4} color="#94a3b8" />
      <ScrollControls pages={12} damping={0.25}>
        <CameraController />
        <StorybookDiorama />
        <Overlays isMobile={isMobile} />
        <NavListener />
      </ScrollControls>

      {/* High-Performance Post-Processing for 2D Diorama */}
      <EffectComposer disableNormalPass multisampling={0}>
        {/* Soft, magical bloom to enhance the 2D layered assets */}
        <Bloom luminanceThreshold={0.2} mipmapBlur intensity={0.8} radius={0.8} />
      </EffectComposer>
    </>
  );
}
