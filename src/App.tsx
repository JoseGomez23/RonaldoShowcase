import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import { HashRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon } from '@iconify/react';
import ErrorBoundary from './components/ErrorBoundary';
import NotFoundPage from './pages/NotFoundPage';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';

const MUSIC_VOLUME = 0.42;

function RoutedShell() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <Routes location={location}>
        <Route path="/" element={<HomePage />} />
          {/* 404 fallback. Was `<HomePage />` — silently caught any
              navigation to a route the LLM had emitted but the spec hadn't
              registered, so the user clicked into a dead page and just
              ended up on the homepage with no explanation. NotFoundPage
              surfaces the error and offers a way back. */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

function SiteMusicPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const userPausedRef = useRef(false);
  const isPlayingRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  const fadeVolume = (targetVolume: number, duration = 520, onComplete?: () => void) => {
    const audio = audioRef.current;
    if (!audio) return;

    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
    }

    const startVolume = audio.volume;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - startTime) / duration));
      const eased = 1 - Math.pow(1 - progress, 3);

      audio.volume = startVolume + (targetVolume - startVolume) * eased;

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(step);
        return;
      }

      frameRef.current = null;
      onComplete?.();
    };

    frameRef.current = requestAnimationFrame(step);
  };

  const startMusic = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      audio.loop = true;

      if (audio.paused) {
        audio.volume = 0;
        await audio.play();
      }

      userPausedRef.current = false;
      setIsPlaying(true);
      fadeVolume(MUSIC_VOLUME, 700);
    } catch {
      setIsPlaying(false);
    }
  };

  const pauseMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;

    userPausedRef.current = true;
    fadeVolume(0, 360, () => {
      audio.pause();
      setIsPlaying(false);
    });
  };

  useEffect(() => {
    const unlockMusic = (event: PointerEvent | KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null;

      if (target?.closest('[data-music-control]')) return;

      if (!userPausedRef.current && !isPlayingRef.current) {
        void startMusic();
      }

      document.removeEventListener('pointerdown', unlockMusic);
      document.removeEventListener('keydown', unlockMusic);
    };

    document.addEventListener('pointerdown', unlockMusic, { passive: true });
    document.addEventListener('keydown', unlockMusic);

    return () => {
      document.removeEventListener('pointerdown', unlockMusic);
      document.removeEventListener('keydown', unlockMusic);
    };
  }, []);

  return (
    <>
      <audio ref={audioRef} src="/audio/epic-theme.mp3" preload="auto" loop />
      <button
        type="button"
        data-music-control
        aria-label={isPlaying ? 'Pause music' : 'Play music'}
        title={isPlaying ? 'Pause music' : 'Play music'}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();

          if (isPlaying) {
            pauseMusic();
            return;
          }

          void startMusic();
        }}
        className="fixed bottom-5 right-5 z-[90] inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white shadow-2xl shadow-black/30 backdrop-blur-xl transition-transform hover:scale-105 active:scale-95"
      >
        <Icon icon={isPlaying ? 'mdi:volume-high' : 'mdi:volume-off'} className="h-5 w-5" />
        <span className="sr-only">{isPlaying ? 'Pause music' : 'Play music'}</span>
        <span
          aria-hidden="true"
          className={`absolute -right-1 -top-1 h-3 w-3 rounded-full border border-black/40 bg-[#D4AF37] transition-opacity ${isPlaying ? 'opacity-100' : 'opacity-0'}`}
        />
      </button>
    </>
  );
}

function CustomScrollbar() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetRef = useRef(0);
  const [scrollState, setScrollState] = useState({
    progress: 0,
    thumbHeight: 80,
    visible: false,
  });

  useEffect(() => {
    let frameId: number | null = null;

    const updateScrollbar = () => {
      frameId = null;
      const doc = document.documentElement;
      const scrollable = Math.max(0, doc.scrollHeight - window.innerHeight);
      const trackHeight = Math.max(1, window.innerHeight - 112);
      const thumbHeight = scrollable > 0
        ? Math.max(52, Math.min(trackHeight, (window.innerHeight / doc.scrollHeight) * trackHeight))
        : trackHeight;

      const nextState = {
        progress: scrollable > 0 ? window.scrollY / scrollable : 0,
        thumbHeight,
        visible: scrollable > 16 && window.scrollY > window.innerHeight * 0.72,
      };

      setScrollState((current) => (
        Math.abs(current.progress - nextState.progress) < 0.001
        && Math.abs(current.thumbHeight - nextState.thumbHeight) < 0.5
        && current.visible === nextState.visible
          ? current
          : nextState
      ));
    };

    const scheduleUpdate = () => {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(updateScrollbar);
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

  const scrollToClientY = (clientY: number, thumbOffset = scrollState.thumbHeight / 2) => {
    const track = trackRef.current;
    if (!track) return;

    const rect = track.getBoundingClientRect();
    const maxThumbTravel = Math.max(1, rect.height - scrollState.thumbHeight);
    const thumbTop = Math.min(maxThumbTravel, Math.max(0, clientY - rect.top - thumbOffset));
    const progress = thumbTop / maxThumbTravel;
    const scrollable = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    window.scrollTo({ top: scrollable * progress, behavior: 'auto' });
  };

  const handleTrackPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;

    event.preventDefault();
    scrollToClientY(event.clientY);
  };

  const handleThumbPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);

    const rect = event.currentTarget.getBoundingClientRect();
    dragOffsetRef.current = event.clientY - rect.top;
  };

  const handleThumbPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;

    scrollToClientY(event.clientY, dragOffsetRef.current);
  };

  const maxThumbTravel = Math.max(0, window.innerHeight - 112 - scrollState.thumbHeight);
  const thumbTop = scrollState.progress * maxThumbTravel;

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      onPointerDown={handleTrackPointerDown}
      className={`fixed right-3 top-14 z-[92] hidden h-[calc(100vh-7rem)] w-3 rounded-full border border-white/10 bg-black/18 p-[3px] shadow-2xl shadow-black/20 backdrop-blur-md transition-opacity duration-300 md:block ${
        scrollState.visible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <div
        onPointerDown={handleThumbPointerDown}
        onPointerMove={handleThumbPointerMove}
        className="absolute left-[3px] right-[3px] rounded-full bg-[#D4AF37] shadow-[0_0_18px_rgba(212,175,55,0.55)] transition-[background-color,box-shadow] hover:bg-[#f1cf63]"
        style={{
          height: scrollState.thumbHeight,
          transform: `translateY(${thumbTop}px)`,
          touchAction: 'none',
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ErrorBoundary>
        <div>
          <Navbar />
          <main id="main" className="min-h-[calc(100vh-var(--navbar-height,4rem))]">
            <RoutedShell />
          </main>
          <Footer />
          <SiteMusicPlayer />
          <CustomScrollbar />
        </div>
      </ErrorBoundary>
    </HashRouter>
  );
}
