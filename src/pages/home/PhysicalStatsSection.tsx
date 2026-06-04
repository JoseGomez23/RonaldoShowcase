import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { Icon } from '@iconify/react';
import Canvas from '@/components/ThreeCanvas';
import { COPY, EASE_EXPO, PHYSICAL_REVEAL_FALLBACK_IMAGE, PHYSICAL_REVEAL_IMAGE, PHYSICAL_STATS } from './homeData';
import { CanvasPointerRef, cloneCenteredModel, getCanvasPointerInfluence, useCanvasPointer } from './threeUtils';

function PhysicalStatCard({ stat, index }: { stat: typeof PHYSICAL_STATS[number]; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.45 }}
      transition={{ duration: 0.64, ease: EASE_EXPO, delay: index * 0.06 }}
      className="border border-white/10 bg-white/[0.055] p-4 shadow-2xl shadow-black/20 backdrop-blur-md sm:p-5 xl:p-4"
    >
      <div className="flex items-end justify-between gap-4">
        <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">{stat.label}</div>
        <Icon icon="mdi:chart-timeline-variant-shimmer" className="h-5 w-5 text-white/32" />
      </div>
      <div className="mt-5 flex items-baseline gap-2">
        <span className="font-display text-4xl font-bold leading-none tracking-tight text-white sm:text-5xl">
          {stat.value}
        </span>
        {stat.unit && <span className="font-mono text-xs uppercase tracking-[0.22em] text-white/46">{stat.unit}</span>}
      </div>
      <p className="mt-4 text-sm leading-relaxed text-white/58">{stat.description}</p>
    </motion.div>
  );
}

const PHYSICAL_LIQUID_TRAIL = [
  { radius: 0.72, alpha: 0.88, lag: 0.34 },
  { radius: 0.5, alpha: 0.72, lag: 0.26 },
  { radius: 0.34, alpha: 0.5, lag: 0.2 },
  { radius: 0.23, alpha: 0.34, lag: 0.16 },
] as const;

function PhysicalLiquidRevealLayer({
  image,
  fallbackImage,
  containerRef,
}: {
  image: string;
  fallbackImage: string;
  containerRef: React.RefObject<HTMLElement>;
}) {
  const rawId = React.useId();
  const idBase = useMemo(() => `physical-liquid-${rawId.replace(/:/g, '')}`, [rawId]);
  const filterId = `${idBase}-goo`;
  const maskId = `${idBase}-mask`;
  const frameRef = useRef<number | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);
  const mainBlobRef = useRef<SVGCircleElement | null>(null);
  const trailBlobRefs = useRef<Array<SVGCircleElement | null>>([]);
  const targetRef = useRef({ x: 0, y: 0 });
  const blobsRef = useRef(PHYSICAL_LIQUID_TRAIL.map(() => ({ x: 0, y: 0 })));
  const mainRef = useRef({ x: 0, y: 0, radius: 0 });
  const hasPointerRef = useRef(false);
  const isActiveRef = useRef(false);
  const [dimensions, setDimensions] = useState({ width: 1, height: 1 });
  const [displayImage, setDisplayImage] = useState(image);
  const [layerIsNear, setLayerIsNear] = useState(false);

  useEffect(() => {
    setDisplayImage(image);
  }, [image]);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || typeof ResizeObserver === 'undefined') return;

    const syncBounds = () => {
      const rect = layer.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      const start = { x: width * 0.5, y: height * 0.42 };

      setDimensions({ width, height });

      if (!hasPointerRef.current) {
        targetRef.current = start;
        mainRef.current = { ...start, radius: Math.min(Math.max(width * 0.2, 96), 172) };
        blobsRef.current.forEach((blob) => {
          blob.x = start.x;
          blob.y = start.y;
        });
      }
    };

    syncBounds();

    const observer = new ResizeObserver(syncBounds);
    observer.observe(layer);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const layer = layerRef.current;
    if (!container || !layer) return;

    const updatePointerTarget = (event: PointerEvent) => {
      const rect = layer.getBoundingClientRect();
      targetRef.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
      hasPointerRef.current = true;
      isActiveRef.current = true;
    };

    const handlePointerLeave = () => {
      isActiveRef.current = false;
      targetRef.current = {
        x: dimensions.width * 0.5,
        y: dimensions.height * 0.42,
      };
    };

    container.addEventListener('pointerenter', updatePointerTarget);
    container.addEventListener('pointermove', updatePointerTarget);
    container.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      container.removeEventListener('pointerenter', updatePointerTarget);
      container.removeEventListener('pointermove', updatePointerTarget);
      container.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [containerRef, dimensions.height, dimensions.width]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') {
      setLayerIsNear(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setLayerIsNear((current) => (current === entry.isIntersecting ? current : entry.isIntersecting)),
      { rootMargin: '320px 0px' },
    );

    observer.observe(container);

    return () => observer.disconnect();
  }, [containerRef]);

  useEffect(() => {
    if (!layerIsNear) return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderFrame = () => {
      const { width, height } = dimensions;
      const target = targetRef.current;
      const main = mainRef.current;
      const activeRadius = Math.min(Math.max(width * 0.24, 118), 192);
      const restingRadius = Math.min(Math.max(width * 0.17, 82), 142);
      const radiusTarget = isActiveRef.current || !hasPointerRef.current ? activeRadius : restingRadius;
      const follow = prefersReducedMotion ? 1 : isActiveRef.current ? 0.22 : 0.12;

      main.x += (target.x - main.x) * follow;
      main.y += (target.y - main.y) * follow;
      main.radius += (radiusTarget - main.radius) * (prefersReducedMotion ? 1 : 0.12);

      mainBlobRef.current?.setAttribute('cx', `${main.x}`);
      mainBlobRef.current?.setAttribute('cy', `${main.y}`);
      mainBlobRef.current?.setAttribute('r', `${main.radius}`);

      let previous: { x: number; y: number } = main;

      blobsRef.current.forEach((blob, index) => {
        const config = PHYSICAL_LIQUID_TRAIL[index];
        const lag = prefersReducedMotion ? 1 : config.lag;
        blob.x += (previous.x - blob.x) * lag;
        blob.y += (previous.y - blob.y) * lag;

        const node = trailBlobRefs.current[index];
        if (node) {
          node.setAttribute('cx', `${blob.x}`);
          node.setAttribute('cy', `${blob.y}`);
          node.setAttribute('r', `${main.radius * config.radius}`);
          node.setAttribute('opacity', `${config.alpha}`);
        }

        previous = blob;
      });

      if (width > 1 && height > 1) {
        frameRef.current = requestAnimationFrame(renderFrame);
      }
    };

    frameRef.current = requestAnimationFrame(renderFrame);

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [dimensions, layerIsNear]);

  const handleImageError = () => {
    setDisplayImage((currentImage) => (currentImage === fallbackImage ? currentImage : fallbackImage));
  };

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      <img
        src={displayImage}
        alt=""
        onError={handleImageError}
        className="absolute inset-0 h-full w-full object-cover opacity-[0.2] grayscale contrast-125 saturate-0"
        draggable={false}
        loading="lazy"
      />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(4,6,10,0.9)_0%,rgba(7,11,18,0.76)_46%,rgba(2,3,5,0.94)_100%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_24%,rgba(212,175,55,0.16),transparent_30%),linear-gradient(135deg,rgba(255,255,255,0.08),transparent_42%)]" />

      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <filter id={filterId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -9"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
          <mask id={maskId} maskUnits="userSpaceOnUse">
            <rect width={dimensions.width} height={dimensions.height} fill="black" />
            <g filter={`url(#${filterId})`}>
              <circle ref={mainBlobRef} cx={dimensions.width / 2} cy={dimensions.height * 0.42} r="140" fill="white" />
              {PHYSICAL_LIQUID_TRAIL.map((blob, index) => (
                <circle
                  key={blob.radius}
                  ref={(node) => {
                    trailBlobRefs.current[index] = node;
                  }}
                  cx={dimensions.width / 2}
                  cy={dimensions.height * 0.42}
                  r={140 * blob.radius}
                  fill="white"
                  opacity={blob.alpha}
                />
              ))}
            </g>
          </mask>
        </defs>
        <image
          href={displayImage}
          x="0"
          y="0"
          width={dimensions.width}
          height={dimensions.height}
          preserveAspectRatio="xMidYMid slice"
          mask={`url(#${maskId})`}
        />
      </svg>

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,transparent_0%,rgba(0,0,0,0)_28%,rgba(0,0,0,0.56)_100%)]" />
      <div className="pointer-events-none absolute inset-x-8 bottom-10 h-px bg-[#D4AF37]/35" />
      <div className="pointer-events-none absolute inset-x-14 bottom-14 h-20 rounded-[50%] border border-white/10" />
      <div className="pointer-events-none absolute left-5 top-5 h-16 w-16 border-l border-t border-[#D4AF37]/60" />
      <div className="pointer-events-none absolute bottom-5 right-5 h-16 w-16 border-b border-r border-[#D4AF37]/60" />
      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/[0.075]" />
      <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/[0.075]" />
    </div>
  );
}

export function PhysicalStatsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);

  return (
    <section
      id="physical"
      ref={sectionRef}
      className="relative isolate z-10 cursor-crosshair overflow-hidden bg-[#0d1117] px-4 py-20 text-white sm:px-6 sm:py-24 md:px-12 md:py-28 lg:px-24"
    >
      <PhysicalLiquidRevealLayer
        image={PHYSICAL_REVEAL_IMAGE}
        fallbackImage={PHYSICAL_REVEAL_FALLBACK_IMAGE}
        containerRef={sectionRef}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_24%,rgba(212,175,55,0.18),transparent_32%),linear-gradient(135deg,rgba(255,255,255,0.05),transparent_38%),linear-gradient(180deg,transparent,rgba(0,0,0,0.3))]" />
      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="mx-auto mb-12 max-w-3xl text-center sm:mb-16">
          <div className="mb-4 font-mono text-[10px] uppercase tracking-[0.24em] text-[#D4AF37] sm:mb-5 sm:text-xs sm:tracking-[0.32em]">Physical Profile</div>
          <h2 className="font-display text-3xl font-bold uppercase leading-[0.92] tracking-tight sm:text-6xl lg:text-7xl">
            {COPY.physical.title}
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-white/64 sm:mt-6 sm:text-lg">
            {COPY.physical.subtitle}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PHYSICAL_STATS.map((stat, index) => (
            <PhysicalStatCard key={stat.label} stat={stat} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

function PhysicalRonaldoScene() {
  const { camera, size, invalidate } = useThree();
  const pointerRef = useCanvasPointer();

  useLayoutEffect(() => {
    if (!(camera instanceof THREE.OrthographicCamera)) return;

    camera.left = -size.width / 2;
    camera.right = size.width / 2;
    camera.top = size.height / 2;
    camera.bottom = -size.height / 2;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, size.height, invalidate]);

  return (
    <>
      <ambientLight intensity={1.25} />
      <hemisphereLight args={['#fff6df', '#080a0e', 1.2]} />
      <directionalLight position={[-180, 240, 360]} intensity={2.4} color="#fff0b8" />
      <directionalLight position={[220, -80, 260]} intensity={0.68} color="#ffffff" />
      <Environment preset="studio" />
      <PhysicalRonaldoModel pointerRef={pointerRef} />
    </>
  );
}

function PhysicalRonaldoModel({ pointerRef }: { pointerRef: CanvasPointerRef }) {
  const { gl, size } = useThree();
  const ref = useRef<THREE.Group>(null);
  const { scene } = useGLTF('/models/cr7portugal.glb');

  const model = useMemo(() => {
    return cloneCenteredModel(scene, {
      renderOrder: 520,
      preferEmissiveMapAsDiffuse: true,
      doubleSide: true,
    });
  }, [scene]);

  useFrame(({ clock }) => {
    if (!ref.current) return;

    const targetPixels = size.width < 640 ? size.height * 0.82 : size.height * 0.9;
    const modelScale = targetPixels / model.visualSize;
    const verticalLift = size.width < 640 ? 10 : 8;
    const pointerInfluence = getCanvasPointerInfluence(pointerRef, gl.domElement, 0, verticalLift, 220);

    ref.current.scale.setScalar(modelScale);
    ref.current.position.set(pointerInfluence.x * 32, verticalLift + pointerInfluence.y * 22, 22);
    ref.current.rotation.x = -0.02 - pointerInfluence.y * 0.08;
    ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.55) * 0.16 + pointerInfluence.x * 0.2;
    ref.current.rotation.z = pointerInfluence.x * 0.035;
  });

  return (
    <group ref={ref} renderOrder={520}>
      <primitive object={model.object} />
    </group>
  );
}

