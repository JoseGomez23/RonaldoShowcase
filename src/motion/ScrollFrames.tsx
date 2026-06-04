import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * <ScrollFrames>
 *
 * Apple-style scroll-linked image-sequence. Pin a section, bind the
 * visible frame to the container's scroll progress, and pre-load the
 * sequence so the scrub is frame-accurate.
 *
 * Usage:
 *   <ScrollFrames
 *     frames={(i) => `https://cdn.example.com/seq/${i.toString().padStart(3,'0')}.webp`}
 *     total={60}
 *     heightVh={400}   // 4× viewport → gentle scrub
 *   />
 *
 * The container is `height: {heightVh}vh` and the canvas inside is
 * `position: sticky; top: 0; height: 100vh`. The first 8 frames are
 * pre-loaded eagerly; the rest lazy-load as the user scrolls.
 */
interface Props {
  frames: (index: number) => string;
  total: number;
  heightVh?: number;
  alt?: string;
  className?: string;
  overlay?: React.ReactNode;
}

export function ScrollFrames({
  frames,
  total,
  heightVh = 400,
  alt = 'Product sequence',
  className,
  overlay,
}: Props) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<Array<HTMLImageElement | null>>([]);
  const [loaded, setLoaded] = useState(false);

  const urls = useMemo(() => Array.from({ length: total }, (_, i) => frames(i)), [frames, total]);

  useEffect(() => {
    imagesRef.current = urls.map(() => null);
    const EAGER = Math.min(8, total);
    let loadedCount = 0;
    for (let i = 0; i < EAGER; i++) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = urls[i];
      img.onload = () => {
        imagesRef.current[i] = img;
        loadedCount++;
        if (loadedCount >= EAGER) setLoaded(true);
        if (i === 0) drawFrame(0);
      };
    }
    // Lazy-load the rest in the background.
    for (let i = EAGER; i < total; i++) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = urls[i];
      img.onload = () => { imagesRef.current[i] = img; };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urls.join('|')]);

  function drawFrame(progress: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const idx = Math.min(total - 1, Math.max(0, Math.round(progress * (total - 1))));
    const img = imagesRef.current[idx];
    if (!img) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // Cover-fit the image to the canvas.
    const ar = img.width / img.height;
    const canvasAr = w / h;
    let drawW = w, drawH = h, dx = 0, dy = 0;
    if (ar > canvasAr) {
      drawH = h;
      drawW = h * ar;
      dx = (w - drawW) / 2;
    } else {
      drawW = w;
      drawH = w / ar;
      dy = (h - drawH) / 2;
    }
    ctx.drawImage(img, dx, dy, drawW, drawH);
  }

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    let raf = 0;
    const tick = () => {
      const rect = wrapper.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -rect.top / (rect.height - window.innerHeight)));
      drawFrame(progress);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  return (
    <div
      ref={wrapperRef}
      className={className ?? 'relative w-full bg-black'}
      style={{ height: `${heightVh}vh` }}
      aria-label={alt}
    >
      <div className="sticky top-0 h-screen w-full flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full"
          aria-hidden={true}
        />
        {!loaded && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-12 w-12 rounded-full border-2 border-white/20 border-t-white animate-spin" aria-label="Loading" />
          </div>
        )}
        {overlay && (
          <div className="relative z-10 w-full h-full flex items-center justify-center pointer-events-none">
            {overlay}
          </div>
        )}
      </div>
    </div>
  );
}

export default ScrollFrames;
