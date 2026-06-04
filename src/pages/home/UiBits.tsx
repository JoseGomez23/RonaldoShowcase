import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useMotionValue, useSpring, useTransform, animate } from 'framer-motion';
import { INITIAL_PAGE_REVEAL_VARIANTS, EASE_EXPO } from './homeData';

export function InitialLoadingScreen({ visible }: { visible: boolean }) {
  useEffect(() => {
    if (!visible) return undefined;

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="initial-loader"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, filter: 'blur(8px)', scale: 1.02 }}
          transition={{ duration: 0.7, ease: EASE_EXPO }}
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-[rgb(var(--color-primary))] text-[rgb(var(--color-primary-fg))]"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.18),transparent_34%,rgba(0,0,0,0.45)_100%)]" />
          <div className="relative flex w-full max-w-sm flex-col items-center px-8 text-center">
            <motion.img
              src="/images/ball.png"
              alt=""
              draggable={false}
              className="h-20 w-20 select-none sm:h-24 sm:w-24"
              animate={{ rotate: 360 }}
              transition={{ duration: 1.15, ease: 'linear', repeat: Infinity }}
            />
            <motion.h2
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EASE_EXPO, delay: 0.12 }}
              className="mt-8 font-display text-3xl font-bold uppercase tracking-tight sm:text-4xl"
            >
              Shining trophies
            </motion.h2>
            <div className="mt-7 h-px w-48 overflow-hidden bg-white/10">
              <motion.div
                className="h-full w-full origin-left bg-[#D4AF37]"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.5, ease: EASE_EXPO }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function InitialPageReveal({ enabled }: { enabled: boolean }) {
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    if (enabled) {
      setShouldRender(true);
    }
  }, [enabled]);

  if (!shouldRender) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden bg-[rgb(var(--color-primary))]"
      initial="concealed"
      animate="revealed"
      variants={INITIAL_PAGE_REVEAL_VARIANTS}
      onAnimationComplete={() => setShouldRender(false)}
    >
      <motion.div
        className="absolute inset-0 bg-[radial-gradient(circle_at_50%_44%,rgba(212,175,55,0.2),transparent_34%,rgba(0,0,0,0.62)_100%)]"
        initial={{ scale: 0.96, opacity: 0.9 }}
        animate={{ scale: 1.08, opacity: 0 }}
        transition={{ duration: 1.55, ease: EASE_EXPO, delay: 0.58 }}
      />
      <motion.div
        className="absolute left-1/2 top-1/2 h-px w-[42vw] -translate-x-1/2 -translate-y-1/2 bg-[#D4AF37]/55 shadow-[0_0_42px_rgba(212,175,55,0.45)]"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: 1, opacity: [0, 0.85, 0] }}
        transition={{ duration: 1.1, ease: EASE_EXPO, delay: 0.42 }}
      />
    </motion.div>
  );
}

export function AnimatedNumber({ value, suffix }: { value: number, suffix: string }) {
  const motionValue = useMotionValue(0);
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const [display, setDisplay] = useState("0");

  useEffect(() => {
    if (isInView) {
      const controls = animate(motionValue, value, {
        duration: 2.5,
        ease: EASE_EXPO,
        onUpdate: (v) => setDisplay(Math.floor(v).toString())
      });
      return controls.stop;
    }
  }, [isInView, value, motionValue]);

  return (
    <span ref={ref} className="tabular-nums">
      {display}{suffix}
    </span>
  );
}

export function ReactiveConquestImage({ image, title }: { image: string; title: string }) {
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const glowX = useMotionValue(50);
  const glowY = useMotionValue(50);

  const springConfig = { stiffness: 95, damping: 18, mass: 0.55 };
  const imageX = useSpring(useTransform(pointerX, [-0.5, 0.5], [-18, 18]), springConfig);
  const imageY = useSpring(useTransform(pointerY, [-0.5, 0.5], [-14, 14]), springConfig);
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [7, -7]), springConfig);
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-7, 7]), springConfig);
  const scale = useSpring(useTransform(pointerX, [-0.5, 0, 0.5], [1.035, 1.045, 1.035]), springConfig);
  const glowLeft = useSpring(glowX, springConfig);
  const glowTop = useSpring(glowY, springConfig);
  const glowLeftPercent = useTransform(glowLeft, (value) => `${value}%`);
  const glowTopPercent = useTransform(glowTop, (value) => `${value}%`);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return;

    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;

    pointerX.set(x - 0.5);
    pointerY.set(y - 0.5);
    glowX.set(x * 100);
    glowY.set(y * 100);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
    glowX.set(50);
    glowY.set(50);
  };

  return (
    <motion.div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      className="w-full lg:w-1/2 aspect-[3/4] relative overflow-hidden rounded-sm group will-change-transform"
    >
      <motion.div
        className="absolute h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#D4AF37]/20 blur-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ left: glowLeftPercent, top: glowTopPercent }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-[rgb(var(--color-secondary))/0.2] z-10 group-hover:bg-transparent transition-colors duration-700" />
      <motion.img
        src={image}
        alt={title}
        className="w-full h-full object-cover scale-105 transition-[filter] duration-700 ease-out group-hover:brightness-110"
        style={{ x: imageX, y: imageY, scale }}
        loading="lazy"
      />
    </motion.div>
  );
}

