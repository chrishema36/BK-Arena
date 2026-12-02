import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX, Sparkles } from 'lucide-react';
import { useArenaStore } from '../stores/useArenaStore';
import { arenaAudio } from '../services/audio';

export function Preloader() {
  const { preloaderDone, setPreloaderDone, setSoundEnabled } = useArenaStore();
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (preloaderDone) return;
    let raf: number;
    const start = performance.now();
    const duration = 2200;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (pct < 100) {
        raf = requestAnimationFrame(tick);
      } else {
        setReady(true);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [preloaderDone]);

  const enterExperience = (withSound: boolean) => {
    if (withSound) {
      arenaAudio.enable();
      arenaAudio.playChime(587.33);
      setSoundEnabled(true);
    } else {
      setSoundEnabled(false);
    }
    setPreloaderDone(true);
  };

  return (
    <AnimatePresence>
      {!preloaderDone && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.75, ease: 'easeInOut' } }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#071426] overflow-hidden px-6"
        >
          {/* Subtle architectural blueprint radial glow */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, rgba(20,87,166,0.28) 0%, rgba(7,20,38,0.96) 68%)',
            }}
          />

          <div className="relative z-10 flex flex-col items-center max-w-lg w-full text-center">
            {/* Progressive 3D Wireframe Construction of BK Arena Silhouette + Imigongo Lines */}
            <div className="relative w-72 h-44 mb-4 flex items-center justify-center">
              <svg viewBox="0 0 360 200" className="w-full h-full">
                {/* Elliptical Dome Roof Ring */}
                <motion.ellipse
                  cx="180"
                  cy="72"
                  rx="132"
                  ry="26"
                  fill="none"
                  stroke="#E9B94B"
                  strokeWidth="1.8"
                  strokeDasharray="600"
                  initial={{ strokeDashoffset: 600, opacity: 0.25 }}
                  animate={{ strokeDashoffset: 0, opacity: 0.95 }}
                  transition={{ duration: 1.8, ease: 'easeInOut' }}
                />
                {/* Imigongo Crown Architectural Band */}
                <motion.path
                  d="M48 72 L48 112 Q180 144 312 112 L312 72"
                  fill="none"
                  stroke="#1457A6"
                  strokeWidth="2.2"
                  strokeDasharray="450"
                  initial={{ strokeDashoffset: 450 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{ duration: 1.5, delay: 0.2, ease: 'easeInOut' }}
                />
                {/* Imigongo Zig-Zag Motif Lines */}
                <motion.path
                  d="M54 92 L72 78 L90 92 L108 78 L126 92 L144 78 L162 92 L180 78 L198 92 L216 78 L234 92 L252 78 L270 92 L288 78 L306 92"
                  fill="none"
                  stroke="#E9B94B"
                  strokeWidth="1.4"
                  strokeDasharray="450"
                  initial={{ strokeDashoffset: 450 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{ duration: 1.5, delay: 0.45, ease: 'easeInOut' }}
                />
                {/* Glazed Curtain Wall Base + Colonnade */}
                <motion.path
                  d="M44 112 L44 146 Q180 176 316 146 L316 112"
                  fill="none"
                  stroke="#93C5FD"
                  strokeWidth="1.5"
                  strokeDasharray="450"
                  initial={{ strokeDashoffset: 450 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{ duration: 1.3, delay: 0.7, ease: 'easeInOut' }}
                />
                {/* Colonnade Vertical Pillars */}
                {[70, 106, 142, 180, 218, 254, 290].map((x, idx) => (
                  <motion.line
                    key={x}
                    x1={x}
                    y1={128}
                    x2={x}
                    y2={156}
                    stroke="#F5F7FA"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: progress > 45 + idx * 5 ? 0.65 : 0 }}
                  />
                ))}
              </svg>

              {/* Official BK Arena White Logo */}
              <motion.img
                src="/assets/brand/bk-arena-logo-white.png"
                alt="BK Arena Official Logo"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: progress > 15 ? 1 : 0, scale: 1 }}
                transition={{ duration: 0.8 }}
                className="absolute w-44 h-auto object-contain drop-shadow-[0_0_24px_rgba(20,87,166,0.55)]"
              />
            </div>

            <p className="text-[11px] uppercase tracking-[0.36em] text-[#E9B94B] font-semibold mb-2">
              KIGALI · RWANDA · AFRICA&apos;S EVENTS HUB
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white mb-5">
              Constructing 3D Arena Architecture
            </h1>

            {/* Progress Bar & Percentage */}
            <div className="w-64 h-1 rounded-full bg-white/10 overflow-hidden mb-3">
              <div
                className="h-full bg-gradient-to-r from-[#1457A6] via-[#38BDF8] to-[#E9B94B] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="text-xs font-mono tracking-widest text-slate-300 mb-8">
              {progress}% LOADED
            </div>

            {/* Sound Preference Entry (Never autoplays before user gesture) */}
            <div className="min-h-[54px] flex flex-wrap items-center justify-center gap-3">
              {ready ? (
                <>
                  <motion.button
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    type="button"
                    onClick={() => enterExperience(true)}
                    className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-white text-sm font-semibold tracking-wide shadow-glow transition active:scale-95"
                  >
                    <Volume2 className="w-4 h-4 text-[#E9B94B]" />
                    Enter with Sound
                  </motion.button>
                  <motion.button
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 }}
                    type="button"
                    onClick={() => enterExperience(false)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 text-slate-200 text-sm font-medium transition active:scale-95"
                  >
                    <VolumeX className="w-4 h-4 text-slate-400" />
                    Enter Muted
                  </motion.button>
                </>
              ) : (
                <span className="inline-flex items-center gap-2 text-xs text-slate-400">
                  <Sparkles className="w-3.5 h-3.5 text-[#E9B94B] animate-pulse" />
                  Initializing Imigongo facade &amp; seating geometry...
                </span>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
