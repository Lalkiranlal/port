import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

import bgVillageImg from '../assets/naruto_bg_village.jpg';
import mgToriiImg from '../assets/naruto_mg_torii.jpg';
import mgLeavesImg from '../assets/naruto_mg_leaf_currents.jpg';
import fgHeadbandImg from '../assets/naruto_fg_headband.jpg';
import cardFoxtailImg from '../assets/naruto_card_foxtail.jpg';
import itachiEndImg from '../assets/itachi_stand_end.jpg';

export default function Loader({ onComplete }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(onComplete, 450);
          return 100;
        }
        return Math.min(100, prev + 25);
      });
    }, 120);

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ scale: 1, opacity: 1 }}
      animate={{
        scale: progress === 100 ? 12 : 1,
        opacity: progress === 100 ? 0 : 1
      }}
      transition={{ duration: 0.45, ease: 'easeInOut' }}
      style={{
        position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
        background: '#050507', zIndex: 9999, display: 'flex',
        flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
      }}
    >
      <div className="cube-scene">
        <div className="cube">
          <div className="cube-face front" style={{ backgroundImage: `url(${fgHeadbandImg})` }}></div>
          <div className="cube-face back" style={{ backgroundImage: `url(${mgLeavesImg})` }}></div>
          <div className="cube-face right" style={{ backgroundImage: `url(${bgVillageImg})` }}></div>
          <div className="cube-face left" style={{ backgroundImage: `url(${mgToriiImg})` }}></div>
          <div className="cube-face top" style={{ backgroundImage: `url(${cardFoxtailImg})` }}></div>
          <div className="cube-face bottom" style={{ backgroundImage: `url(${itachiEndImg})` }}></div>
        </div>
      </div>
    </motion.div>
  );
}
