import React, { useRef, useMemo } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { Cloud, Shield, Zap, Globe, ExternalLink, Activity, Terminal } from 'lucide-react';
import { generateOrganicHairPaths } from '../utils/hairGenerator';

const GithubIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

const projects = [
  {
    title: "CloudNet — Weather AI",
    icon: <Cloud size={24} />,
    points: [
      "National IMD weather monitoring, multi-source ingestion, and AI verification platform.",
      "Real-time radar telemetry processing with interactive meteorological data visualizations.",
      "Deployed and optimized for zero-latency cloud rendering on Vercel."
    ],
    tags: ["TypeScript", "Next.js", "Weather API", "AI Ingestion", "Vercel"],
    liveUrl: "https://cloudnet-eight.vercel.app",
    githubUrl: "https://github.com/Lalkiranlal/cloudnet"
  },
  {
    title: "ICES Platform",
    icon: <Activity size={24} />,
    points: [
      "Full-stack coastal and environmental intelligence platform.",
      "Architected with Python microservices and PostgreSQL/PLpgSQL geospatial backend.",
      "High-performance TypeScript interface with real-time sensor analytics."
    ],
    tags: ["TypeScript", "Python", "FastAPI", "PostgreSQL", "Vercel"],
    liveUrl: "https://ices-frontend.vercel.app",
    githubUrl: "https://github.com/Lalkiranlal/ICES-Frontend"
  },
  {
    title: "JOB-HUNTER AI",
    icon: <Zap size={24} />,
    points: [
      "Automated job discovery, application tracking, and AI career scouting platform.",
      "Intelligent resume parsing and automated match scoring across hiring portals.",
      "Interactive dashboard with real-time application pipelines."
    ],
    tags: ["Python", "Automation", "Analytics", "Web App", "Vercel"],
    liveUrl: "https://job-hunter-one-swart.vercel.app",
    githubUrl: "https://github.com/Lalkiranlal/JOB-HUNTER"
  },
  {
    title: "MacFileBridge",
    icon: <Terminal size={24} />,
    points: [
      "Lightweight desktop file transfer and system bridge utility tailored for macOS.",
      "Low-latency streaming protocol for seamless local and network transfers.",
      "Clean web interface with real-time transfer progress monitoring."
    ],
    tags: ["JavaScript", "Node.js", "P2P", "System Utility", "Vercel"],
    liveUrl: "https://mac-file-bridge.vercel.app",
    githubUrl: "https://github.com/Lalkiranlal/MacFileBridge"
  },
  {
    title: "Attendee Suite",
    icon: <Shield size={24} />,
    points: [
      "Mobile-first workforce and field staff attendance management system.",
      "Features GPS geofencing, real-time check-in/out, and admin dashboard.",
      "Automated report generation and data export to Excel."
    ],
    tags: ["Flutter", "Dart", "Node.js", "MongoDB", "Geolocation"],
    githubUrl: "https://github.com/Lalkiranlal/Attendee"
  },
  {
    title: "Rapidor Enterprise",
    icon: <Shield size={24} />,
    points: [
      "High-concurrency offline-first B2B sales automation engine with AutoSync.",
      "Deep enterprise ERP integration with SAP, Tally, and QuickBooks.",
      "Engineered for mission-critical order creation and catalogue management."
    ],
    tags: ["Flutter", "Offline-First", "Hive", "ERP APIs", "AutoSync"],
    githubUrl: "https://github.com/Lalkiranlal"
  }
];

export default function Projects() {
  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"]
  });

  const smoothProgress = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });

  const y1 = useTransform(smoothProgress, [0, 1], [100, -100]);
  const y2 = useTransform(smoothProgress, [0, 1], [-100, 100]);
  const threadDraw = useTransform(smoothProgress, [0, 1], [0, 1]);
  
  const hairPaths = useMemo(() => generateOrganicHairPaths(0, 0, 0, 1500, 7, 15, 0.008), []);

  return (
    <section id="projects" ref={sectionRef} style={{ position: 'relative' }}>
      <div style={{ 
        position: 'absolute', 
        top: 0, 
        left: '50%', 
        transform: 'translateX(-50%)', 
        width: '100%', 
        maxWidth: '800px', 
        height: '100%', 
        zIndex: 0, 
        pointerEvents: 'none' 
      }}>
        <svg viewBox="0 0 800 1500" preserveAspectRatio="xMidYMin slice" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          {hairPaths.map((path, i) => (
            <motion.path 
              key={i} 
              d={path} 
              stroke={i % 2 === 0 ? "var(--color-sunfire-orange)" : "var(--color-mural-red)"} 
              strokeWidth={i % 3 === 0 ? "3" : "1.5"} 
              fill="none" 
              style={{ pathLength: threadDraw, filter: 'drop-shadow(0 0 5px rgba(255,145,0,0.6))' }} 
            />
          ))}
        </svg>
      </div>

      <div style={{ textAlign: 'center', marginBottom: '2.5rem', position: 'relative', zIndex: 1 }}>
        <h2 className="deity-heading" style={{ fontSize: '3rem' }}>System Logs & Repositories</h2>
      </div>
      
      <div className="projects-parallax-container" style={{ position: 'relative', zIndex: 1, paddingLeft: '2rem' }}>
        <motion.div className="parallax-column" style={{ y: y1 }}>
          <ProjectCard project={projects[0]} />
          <ProjectCard project={projects[2]} />
          <ProjectCard project={projects[4]} />
        </motion.div>

        <motion.div className="parallax-column" style={{ y: y2 }}>
          <ProjectCard project={projects[1]} />
          <ProjectCard project={projects[3]} />
          <ProjectCard project={projects[5]} />
        </motion.div>
      </div>
    </section>
  );
}

function ProjectCard({ project }) {
  return (
    <div className="shadow-card" style={{ display: 'flex', flexDirection: 'column', height: '100%', marginBottom: '2rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
          <div style={{ color: 'var(--color-sunfire-orange)' }}>
            {project.icon}
          </div>
          <h3 style={{ margin: 0, fontSize: '1.6rem', color: 'var(--color-text-bright)' }}>{project.title}</h3>
        </div>
        {project.liveUrl && (
          <span className="project-live-indicator">
            <span className="pulse-dot" />
            Vercel
          </span>
        )}
      </div>
      
      <ul style={{ listStyleType: 'none', padding: 0, marginBottom: '1.5rem', flex: 1 }}>
        {project.points.map((point, i) => (
          <li key={i} style={{ marginBottom: '0.8rem', color: 'var(--color-text-main)', lineHeight: 1.6, fontSize: '1.05rem' }}>
            <span style={{ color: 'var(--color-sys-blue)', marginRight: '8px' }}>▸</span> {point}
          </li>
        ))}
      </ul>
      
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.2rem' }}>
        {project.tags.map((tag, i) => (
          <span key={i} style={{ padding: '3px 10px', background: 'rgba(0, 229, 255, 0.1)', border: '1px solid var(--color-sys-blue)', color: 'var(--color-sys-blue)', fontSize: '0.85rem', textTransform: 'uppercase', fontFamily: 'monospace' }}>
            {tag}
          </span>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        {project.liveUrl && (
          <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="btn-vercel-live" style={{ fontSize: '0.85rem' }}>
            <Globe size={13} /> Live Demo <ExternalLink size={11} />
          </a>
        )}
        {project.githubUrl && (
          <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-github-code" style={{ fontSize: '0.85rem' }}>
            <GithubIcon size={13} /> Code <ExternalLink size={11} />
          </a>
        )}
      </div>
    </div>
  );
}
