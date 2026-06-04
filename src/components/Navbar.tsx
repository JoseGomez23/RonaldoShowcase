import { useState } from 'react';
import { motion, useScroll, useMotionValueEvent } from 'framer-motion';

const EASE_EXPO = [0.16, 1, 0.3, 1] as const;

export default function NavBar() {
  const [hidden, setHidden] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    if (latest > previous && latest > 80) {
      setHidden(true);
    } else {
      setHidden(false);
    }
  });

  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: hidden ? -140 : 0 }}
      transition={{ duration: 0.55, ease: EASE_EXPO, delay: hidden ? 0 : 0.15 }}
      className="fixed top-4 inset-x-0 z-50 flex items-center justify-between px-4 sm:px-6 lg:px-10 pointer-events-none"
    >
      <div
        aria-label="CR7 Home"
        className="pointer-events-none relative inline-flex h-12 w-12 items-center justify-center rounded-full p-[2px] shadow-lg"
        style={{
          background: 'conic-gradient(from 200deg, rgba(255,255,255,0.4), rgba(255,255,255,0.05) 50%, rgba(255,255,255,0.4))',
        }}
      >
        <span className="flex h-full w-full items-center justify-center rounded-full bg-[rgb(var(--color-primary))] text-[14px] font-display font-bold tracking-tighter text-[rgb(var(--color-primary-fg))]">
          CR7
        </span>
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full"
        />
      </div>

      <div className="pointer-events-none hidden items-center rounded-full border border-[rgb(var(--color-primary-fg))/0.15] bg-[rgb(var(--color-primary))/0.4] px-5 py-2.5 shadow-2xl shadow-black/20 backdrop-blur-xl md:flex">
        <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-[rgb(var(--color-primary-fg))]">
          Legacy Experience
        </span>
      </div>

      {/* Right status mark */}
      <div className="pointer-events-auto flex items-center gap-3">
        <div
          aria-hidden="true"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[rgb(var(--color-primary-fg))/0.15] bg-[rgb(var(--color-primary))/0.4] text-[rgb(var(--color-primary-fg))] shadow-lg backdrop-blur-xl"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-[#D4AF37] shadow-[0_0_18px_rgba(212,175,55,0.85)]" />
        </div>
      </div>
    </motion.header>
  );
}
