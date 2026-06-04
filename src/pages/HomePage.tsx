import React, { Suspense, useEffect, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Icon } from '@iconify/react';
import Canvas from '@/components/ThreeCanvas';
import { useDocumentTitle } from '@/lib/utils';
import { AchievementsWritingSection } from './home/AchievementsWritingSection';
import { BallonDorAssemblySection } from './home/BallonDorAssemblySection';
import { BallonDorShelfSection } from './home/BallonDorShelfSection';
import { CareerTimelineSection, CareerWorldMapSection } from './home/CareerSections';
import { GoalStormSection } from './home/GoalStormSection';
import { COPY, EASE_EXPO, INITIAL_LOADING_ASSETS } from './home/homeData';
import { MatchesSection } from './home/MatchesSection';
import { PhysicalStatsSection } from './home/PhysicalStatsSection';
import { GlobalBallonDorJourneyOverlay, GlobalJabulaniOverlay, Scene } from './home/ThreeOverlays';
import { AnimatedNumber, InitialLoadingScreen, InitialPageReveal, ReactiveConquestImage } from './home/UiBits';
import { preloadInitialAsset, waitForWindowLoad } from './home/threeUtils';

export default function HomePage() {
  useDocumentTitle('CR7 Legacy | The Ultimate Cristiano Ronaldo Experience');

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [heroCanvasIsActive, setHeroCanvasIsActive] = useState(true);
  const { scrollYProgress } = useScroll();
  const heroY = useTransform(scrollYProgress, [0, 0.2], ['0%', '20%']);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0]);

  useEffect(() => {
    let isMounted = true;

    const minimumDelay = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 1450);
    });

    Promise.all([
      minimumDelay,
      waitForWindowLoad(),
      Promise.allSettled(INITIAL_LOADING_ASSETS.map((src) => preloadInitialAsset(src))),
    ]).then(() => {
      if (isMounted) {
        setIsInitialLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let frameId: number | null = null;

    const updateHeroCanvasState = () => {
      frameId = null;
      const nextIsActive = window.scrollY < window.innerHeight * 1.5;
      setHeroCanvasIsActive((current) => (current === nextIsActive ? current : nextIsActive));
    };

    const scheduleUpdate = () => {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(updateHeroCanvasState);
    };

    scheduleUpdate();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);

      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, []);

  return (
    <main className="relative w-full bg-[rgb(var(--color-primary))] text-[rgb(var(--color-primary-fg))] selection:bg-[#D4AF37] selection:text-[rgb(var(--color-primary))]">
      <InitialLoadingScreen visible={isInitialLoading} />
      <InitialPageReveal enabled={!isInitialLoading} />

      {heroCanvasIsActive && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          <Canvas
            camera={{ position: [0, 0, 6], fov: 35 }}
            dpr={[0.75, 1]}
            gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
          >
            <Suspense fallback={null}>
              <Scene />
            </Suspense>
          </Canvas>
        </div>
      )}

      <GlobalBallonDorJourneyOverlay />
      <GlobalJabulaniOverlay />

      <section id="hero" className="relative h-screen w-full overflow-hidden z-10 flex flex-col justify-center px-6 md:px-12 lg:px-24">
        <motion.div
          style={{ y: heroY, opacity: heroOpacity }}
          className="absolute inset-0 -z-10"
        >
          <img
            src="/images/stadium.jpg"
            alt="Cinematic Stadium"
            className="w-full h-full object-cover opacity-40 mix-blend-overlay"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[rgb(var(--color-primary))] via-[rgb(var(--color-primary))/0.5] to-transparent" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgb(var(--color-primary))_100%)] opacity-80" />
        </motion.div>

        <div className="max-w-5xl mt-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE_EXPO, delay: 0.2 }}
            className="inline-flex items-center gap-3 px-4 py-2 rounded-full border border-[rgb(var(--color-primary-fg))/0.15] bg-[rgb(var(--color-primary-fg))/0.05] backdrop-blur-md mb-8"
          >
            <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse" />
            <span className="text-xs font-mono uppercase tracking-widest text-[rgb(var(--color-primary-fg))/0.8]">Immersive Experience</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 40, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 1.2, ease: EASE_EXPO, delay: 0.4 }}
            className="font-display text-6xl sm:text-8xl lg:text-[10rem] font-bold leading-[0.85] tracking-tighter uppercase"
          >
            {COPY.hero.title.split(':').map((part, i) => (
              <React.Fragment key={i}>
                {i === 0 ? <span className="text-transparent bg-clip-text bg-gradient-to-b from-[#FFF] to-[#A0A0A0]">{part}</span> : <span className="block text-[#D4AF37]">{part}</span>}
              </React.Fragment>
            ))}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE_EXPO, delay: 0.6 }}
            className="mt-8 max-w-2xl text-lg md:text-xl text-[rgb(var(--color-primary-fg))/0.7] font-body leading-relaxed"
          >
            {COPY.hero.subtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE_EXPO, delay: 0.8 }}
            className="mt-12"
          >
            <div className="relative inline-flex overflow-hidden rounded-sm bg-[#D4AF37] px-8 py-4 text-sm font-bold uppercase tracking-widest text-[rgb(var(--color-primary))]">
              <span className="relative z-10 flex items-center gap-2">
                Dive into the tribute
                <Icon icon="mdi:chevron-double-down" className="w-4 h-4" />
              </span>
              <div className="absolute inset-0 bg-white/12" />
            </div>
          </motion.div>
        </div>
      </section>

      <section className="relative z-10 py-32 px-6 md:px-12 lg:px-24 border-t border-[rgb(var(--color-primary-fg))/0.05] bg-[rgb(var(--color-primary))/0.8] backdrop-blur-xl">
        <div className="max-w-7xl mx-auto">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: EASE_EXPO }}
            className="text-sm font-mono uppercase tracking-[0.3em] text-[#D4AF37] mb-16"
          >
            {COPY.stats.title}
          </motion.h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-8">
            {COPY.stats.items.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: EASE_EXPO, delay: i * 0.1 }}
                className="flex flex-col gap-4"
              >
                <div className="text-5xl md:text-7xl font-display font-bold tracking-tighter text-[rgb(var(--color-primary-fg))]">
                  <AnimatedNumber value={stat.value} suffix={stat.suffix} />
                </div>
                <div className="h-px w-12 bg-[#D4AF37]/50" />
                <div className="text-sm font-mono uppercase tracking-wider text-[rgb(var(--color-primary-fg))/0.6]">
                  {stat.label}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <CareerTimelineSection />
      <CareerWorldMapSection />

      <section
        id="clubs"
        className="relative z-10 overflow-hidden bg-[rgb(var(--color-secondary))] text-[rgb(var(--color-secondary-fg))]"
      >
        <div className="relative z-10 isolate max-w-7xl mx-auto px-6 md:px-12 lg:px-24 py-32">
          <div className="mb-24">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: EASE_EXPO }}
              className="text-4xl md:text-6xl font-display font-bold uppercase tracking-tighter"
            >
              {COPY.clubs.title}
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: EASE_EXPO, delay: 0.1 }}
              className="mt-4 text-lg text-[rgb(var(--color-secondary-fg))/0.6] font-mono uppercase tracking-widest"
            >
              {COPY.clubs.subtitle}
            </motion.p>
          </div>

          <div className="space-y-32">
            {COPY.clubs.items.map((club, i) => (
              <motion.div
                key={club.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-20%' }}
                transition={{ duration: 1, ease: EASE_EXPO }}
                className={`flex flex-col ${i % 2 === 0 ? 'lg:flex-row' : 'lg:flex-row-reverse'} gap-12 lg:gap-24 items-center`}
              >
                <ReactiveConquestImage image={club.image} title={club.title} />
                <div className="w-full lg:w-1/2 flex flex-col justify-center">
                  <div className="text-[#D4AF37] font-mono text-sm tracking-[0.2em] mb-6">CHAPTER 0{i + 1}</div>
                  <h3 className="text-4xl md:text-5xl font-display font-bold uppercase tracking-tight mb-6">{club.title}</h3>
                  <p className="text-lg text-[rgb(var(--color-secondary-fg))/0.7] leading-relaxed max-w-md">
                    {club.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <BallonDorShelfSection />
      <GoalStormSection />
      <PhysicalStatsSection />
      <MatchesSection />
      <AchievementsWritingSection />
      <BallonDorAssemblySection />

      <footer className="relative z-10 border-t border-white/10 bg-[rgba(16,18,22,0.68)] px-6 py-12 shadow-[0_-24px_80px_rgba(0,0,0,0.32)] backdrop-blur-xl md:px-12 lg:px-24">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-2xl font-display font-bold tracking-tighter text-[rgb(var(--color-primary-fg))]">
            CR7<span className="text-[#D4AF37]">.</span>
          </div>
          <p className="text-xs font-mono text-[rgb(var(--color-primary-fg))/0.4] text-center md:text-right max-w-md uppercase tracking-widest">
            {COPY.footer.text}
          </p>
        </div>
      </footer>
    </main>
  );
}
