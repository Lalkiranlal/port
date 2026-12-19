import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, Globe, ExternalLink, Terminal } from 'lucide-react';
import { toggleAudio, isAudioMuted, playClickSound, playHoverSound } from '../utils/audioFx';

const GithubIcon = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

export default function TopHud({ isMobile }) {
  const [muted, setMuted] = useState(isAudioMuted());

  const handleMuteToggle = () => {
    const isNowMuted = toggleAudio();
    setMuted(isNowMuted);
    if (!isNowMuted) playClickSound();
  };

  return (
    <header className="top-hud-bar">
      {/* Left Brand Identity */}
      <div className="hud-brand-group">
        <span className="hud-dev-tag">
          Kiran Lal K {!isMobile && <span style={{ color: 'var(--color-text-muted)', fontWeight: 400 }}>· Full-Stack, Mobile & AI</span>}
        </span>
      </div>

      {/* Right Quick Links & Audio Toggle */}
      <div className="hud-actions-group">
        <a 
          href="https://github.com/Lalkiranlal" 
          target="_blank" 
          rel="noreferrer" 
          className="hud-quick-link"
          onMouseEnter={playHoverSound}
          title="GitHub Profile"
        >
          <GithubIcon size={14} />
          {!isMobile && <span>GitHub</span>}
        </a>

        <a 
          href="https://brief-ready-frontend.vercel.app" 
          target="_blank" 
          rel="noreferrer" 
          className="hud-quick-link vercel-pill"
          onMouseEnter={playHoverSound}
          title="Live Flagship Deployment (BriefReady)"
        >
          <Globe size={13} />
          {!isMobile && <span>Live Work</span>}
          <ExternalLink size={11} />
        </a>

        <button 
          onClick={handleMuteToggle}
          className="hud-audio-toggle"
          title={muted ? "Unmute Audio FX" : "Mute Audio FX"}
          onMouseEnter={playHoverSound}
        >
          {muted ? <VolumeX size={15} color="#71717a" /> : <Volume2 size={15} color="var(--color-sys-blue)" />}
        </button>
      </div>
    </header>
  );
}
