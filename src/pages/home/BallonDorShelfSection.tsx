import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Canvas from '@/components/ThreeCanvas';
import { COPY, BALLON_DOR_SHELF_ITEMS, BALLON_DOR_SHELF_REVEAL_DURATION, CHAMPIONS_LEAGUE_SHELF_ITEMS, CHAMPIONS_LEAGUE_SHELF_PASS_DURATION, EASE_EXPO } from './homeData';
import { CanvasPointerRef, cloneCenteredModel, getCanvasPointerInfluence, useCanvasPointer } from './threeUtils';

gsap.registerPlugin(ScrollTrigger);

const BALLON_DOR_FALLBACK_IMAGE = "/images/ballon%20d%27or.png";

function getShelfSlotX(index: number, width: number): number {
  const usableWidth = width < 640 ? width * 0.74 : width * 0.72;
  const slotGap = usableWidth / 4;
  return -usableWidth / 2 + slotGap * index;
}

export function BallonDorShelfSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const shelfRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const [shelfIsActive, setShelfIsActive] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') {
      setShelfIsActive(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setShelfIsActive(entry.isIntersecting),
      { rootMargin: '320px 0px' },
    );

    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const shelf = shelfRef.current;
    if (!section || !shelf) return;

    const ctx = gsap.context(() => {
      gsap.set(shelf, {
        xPercent: -112,
        autoAlpha: 0.42,
        rotateY: -10,
        transformOrigin: 'left center',
      });
      gsap.set(progressRef.current, {
        scaleX: 0,
        transformOrigin: 'left center',
      });

      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.7,
          invalidateOnRefresh: true,
        },
      });

      timeline
        .to(shelf, {
          xPercent: 0,
          autoAlpha: 1,
          rotateY: 0,
          duration: 0.22,
          ease: 'power2.out',
        }, 0)
        .to(progressRef.current, {
          scaleX: 1,
          duration: 1,
          ease: 'none',
        }, 0);
    }, section);

    ScrollTrigger.refresh();

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="trophy-shelf"
      ref={sectionRef}
      className="relative z-10 h-[380vh] min-h-[2300px] overflow-visible bg-[rgb(var(--color-primary))] text-[rgb(var(--color-primary-fg))]"
    >
      <div className="sticky top-0 flex h-screen min-h-[620px] items-center overflow-hidden px-4 py-14 sm:min-h-[680px] sm:px-6 sm:py-20 md:px-12 lg:px-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_82%_24%,rgba(212,175,55,0.16),transparent_32%),linear-gradient(135deg,rgba(255,255,255,0.05),transparent_36%)]" />

        <div className="relative z-10 grid w-full max-w-7xl grid-cols-1 items-center gap-7 sm:gap-10 lg:grid-cols-[minmax(0,0.82fr)_minmax(280px,0.38fr)]">
          <div
            ref={shelfRef}
            className="relative h-[300px] w-full max-w-5xl [transform-style:preserve-3d] will-change-transform sm:h-[430px] lg:h-[520px]"
          >
            <div className="absolute inset-x-0 bottom-[16%] h-12 rounded-sm bg-gradient-to-r from-[#332014] via-[#a77433] to-[#2a1a11] shadow-[0_28px_50px_rgba(0,0,0,0.5)]" />
            <div className="absolute inset-x-[3%] bottom-[27%] h-6 rounded-sm bg-gradient-to-r from-[#e4bd67] via-[#7a4c24] to-[#f2c86c] shadow-[0_12px_30px_rgba(0,0,0,0.42)]" />
            <div className="absolute inset-x-[6%] bottom-[24%] h-2 bg-[#f1d088]/70" />
            <div className="absolute bottom-[16%] left-[4%] h-[48%] w-5 rounded-sm bg-gradient-to-b from-[#d8a950] via-[#6a3f20] to-[#21140d] shadow-[10px_0_30px_rgba(0,0,0,0.35)]" />
            <div className="absolute bottom-[16%] right-[4%] h-[48%] w-5 rounded-sm bg-gradient-to-b from-[#d8a950] via-[#6a3f20] to-[#21140d] shadow-[-10px_0_30px_rgba(0,0,0,0.35)]" />

            <div className="absolute inset-x-[11%] bottom-[30%] z-10 grid grid-cols-5 gap-2">
              {BALLON_DOR_SHELF_ITEMS.map((item) => (
                <div key={item.index} className="flex flex-col items-center gap-2">
                  <div className="h-2 w-10 rounded-full bg-[#f0c86a]/25 shadow-[0_0_20px_rgba(212,175,55,0.26)] sm:w-16" />
                  <div className="font-mono text-[10px] tracking-[0.28em] text-[#D4AF37]/55">0{item.index + 1}</div>
                </div>
              ))}
            </div>

            <div className="absolute inset-x-0 top-[2%] bottom-[12%] z-20">
              {shelfIsActive && (
                <Canvas
                  orthographic
                  frameloop="always"
                  fallback={<BallonDorShelfWebGlFallback triggerRef={sectionRef} />}
                  style={{ pointerEvents: 'none' }}
                  camera={{ position: [0, 0, 100], zoom: 1, near: -1000, far: 1000 }}
                  dpr={[0.75, 1]}
                  gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
                  onCreated={({ gl }) => {
                    gl.setClearColor(0x000000, 0);
                    gl.outputColorSpace = THREE.SRGBColorSpace;
                    gl.toneMapping = THREE.ACESFilmicToneMapping;
                    gl.toneMappingExposure = 1.18;
                  }}
                >
                  <Suspense fallback={null}>
                    <BallonDorShelfScene triggerRef={sectionRef} />
                  </Suspense>
                </Canvas>
              )}
            </div>
          </div>

          <div className="relative z-10 max-w-md lg:justify-self-end">
            <div className="mb-4 font-mono text-[10px] uppercase tracking-[0.24em] text-[#D4AF37] sm:mb-6 sm:text-xs sm:tracking-[0.3em]">Trophy Room</div>
            <h2 className="font-display text-3xl font-bold uppercase leading-[0.92] tracking-tight sm:text-5xl lg:text-6xl">
              {COPY.shelf.title}
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-[rgb(var(--color-primary-fg))/0.66] sm:mt-6 sm:text-lg">
              {COPY.shelf.subtitle}
            </p>
            <div className="mt-7 border-l border-[#D4AF37]/45 pl-5">
              <div className="font-mono text-[10px] uppercase tracking-[0.32em] text-[#D4AF37]">5 Champions</div>
              <p className="mt-2 text-sm uppercase tracking-[0.14em] text-[rgb(var(--color-primary-fg))/0.72]">
                {COPY.shelf.champions}
              </p>
            </div>
            <div className="mt-10 h-1 w-full overflow-hidden rounded-full bg-[rgb(var(--color-primary-fg))/0.1]">
              <div ref={progressRef} className="h-full w-full origin-left bg-[#D4AF37]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BallonDorShelfWebGlFallback({ triggerRef }: { triggerRef: React.RefObject<HTMLElement> }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frameId: number | null = null;

    const syncProgress = () => {
      frameId = null;

      const section = triggerRef.current;
      if (!section) {
        setProgress(0);
        return;
      }

      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      const scrollRange = Math.max(1, section.offsetHeight - window.innerHeight);
      const nextProgress = THREE.MathUtils.clamp((window.scrollY - sectionTop) / scrollRange, 0, 1);

      setProgress(nextProgress);
    };

    const scheduleSync = () => {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(syncProgress);
    };

    scheduleSync();
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync);

    return () => {
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);

      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [triggerRef]);

  return (
    <div className="pointer-events-none absolute inset-0 flex items-end justify-center px-[10%] pb-[2%]" aria-hidden="true">
      <div className="grid w-full grid-cols-5 items-end gap-1.5 sm:gap-3">
        {BALLON_DOR_SHELF_ITEMS.map((item) => {
          const revealProgress = THREE.MathUtils.clamp(
            (progress - item.revealAt) / BALLON_DOR_SHELF_REVEAL_DURATION,
            0,
            1,
          );
          const reveal = THREE.MathUtils.smoothstep(revealProgress, 0, 1);
          const idleY = Math.sin(item.phase) * 7;
          const riseY = (1 - reveal) * 34;
          const shelfDropY = -30;

          return (
            <div
              key={`ballon-dor-fallback-${item.index}`}
              className="flex justify-center will-change-transform"
              style={{
                opacity: reveal,
                transform: `translateY(${shelfDropY + idleY + riseY}px) scale(${0.78 + reveal * 0.22})`,
              }}
            >
              <img
                src={BALLON_DOR_FALLBACK_IMAGE}
                alt=""
                draggable={false}
                loading="lazy"
                className="h-[126px] w-full object-contain drop-shadow-[0_26px_28px_rgba(0,0,0,0.62)] sm:h-[198px] lg:h-[258px]"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BallonDorShelfScene({ triggerRef }: { triggerRef: React.RefObject<HTMLElement> }) {
  const { camera, size, invalidate } = useThree();
  const pointerRef = useCanvasPointer();
  const scrollState = useRef({ progress: 0 });

  useLayoutEffect(() => {
    if (!(camera instanceof THREE.OrthographicCamera)) return;

    camera.left = -size.width / 2;
    camera.right = size.width / 2;
    camera.top = size.height / 2;
    camera.bottom = -size.height / 2;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, size.height, invalidate]);

  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    scrollState.current.progress = 0;
    const tween = gsap.to(scrollState.current, {
      progress: 1,
      ease: 'none',
      scrollTrigger: {
        trigger,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.55,
        invalidateOnRefresh: true,
        onUpdate: () => invalidate(),
      },
    });

    ScrollTrigger.refresh();
    invalidate();

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [triggerRef, invalidate]);

  return (
    <>
      <ambientLight intensity={1.35} />
      <hemisphereLight args={['#fff2c0', '#1b1712', 1.3]} />
      <directionalLight position={[-180, 240, 320]} intensity={2.5} color="#ffe8a3" />
      <directionalLight position={[260, -120, 220]} intensity={0.8} color="#ffffff" />
      <Environment preset="studio" />

      {BALLON_DOR_SHELF_ITEMS.map((item) => (
        <BallonDorShelfModel
          key={item.index}
          index={item.index}
          revealAt={item.revealAt}
          phase={item.phase}
          scrollState={scrollState}
          canvasSize={size}
          pointerRef={pointerRef}
        />
      ))}

      {CHAMPIONS_LEAGUE_SHELF_ITEMS.map((item) => (
        <ChampionsLeagueShelfPassModel
          key={`champions-${item.index}`}
          index={item.index}
          passAt={item.passAt}
          phase={item.phase}
          lane={item.lane}
          scrollState={scrollState}
          canvasSize={size}
          pointerRef={pointerRef}
        />
      ))}
    </>
  );
}

function BallonDorShelfModel({
  index,
  revealAt,
  phase,
  scrollState,
  canvasSize,
  pointerRef,
}: {
  index: number;
  revealAt: number;
  phase: number;
  scrollState: React.MutableRefObject<{ progress: number }>;
  canvasSize: { width: number; height: number };
  pointerRef: CanvasPointerRef;
}) {
  const { gl } = useThree();
  const ref = useRef<THREE.Group>(null);
  const { scene } = useGLTF('/models/ballon_dor.glb');

  const model = useMemo(() => {
    return cloneCenteredModel(scene, { transparent: true, renderOrder: 800 });
  }, [scene]);

  useFrame(({ clock }) => {
    if (!ref.current) return;

    const localProgress = THREE.MathUtils.clamp(
      (scrollState.current.progress - revealAt) / BALLON_DOR_SHELF_REVEAL_DURATION,
      0,
      1,
    );
    const eased = 1 - Math.pow(1 - localProgress, 3);
    const targetY = canvasSize.width < 640 ? -canvasSize.height * 0.18 : -canvasSize.height * 0.2;
    const entryLift = (1 - eased) * -canvasSize.height * 0.34;
    const settleBounce = Math.sin(eased * Math.PI) * 12;
    const slotX = getShelfSlotX(index, canvasSize.width);
    const baseY = targetY + entryLift + settleBounce;
    const pointerInfluence = getCanvasPointerInfluence(pointerRef, gl.domElement, slotX, baseY, 150);

    ref.current.visible = localProgress > 0.01;
    ref.current.position.set(slotX + pointerInfluence.x * 18, baseY + pointerInfluence.y * 14, 28 + index);
    ref.current.rotation.x = -0.08 - pointerInfluence.y * 0.16;
    ref.current.rotation.y = clock.elapsedTime * 1.18 + phase + pointerInfluence.x * 0.26;
    ref.current.rotation.z = pointerInfluence.x * 0.08;

    const basePixels = canvasSize.width < 640 ? 72 : canvasSize.width < 1024 ? 96 : 124;
    const modelScale = (basePixels / model.visualSize) * (0.58 + eased * 0.42);
    ref.current.scale.setScalar(modelScale);
    model.materials.forEach((material) => {
      material.opacity = eased;
    });
  });

  return (
    <group ref={ref} renderOrder={800}>
      <primitive object={model.object} />
    </group>
  );
}

function ChampionsLeagueShelfPassModel({
  index,
  passAt,
  phase,
  lane,
  scrollState,
  canvasSize,
  pointerRef,
}: {
  index: number;
  passAt: number;
  phase: number;
  lane: number;
  scrollState: React.MutableRefObject<{ progress: number }>;
  canvasSize: { width: number; height: number };
  pointerRef: CanvasPointerRef;
}) {
  const { gl } = useThree();
  const ref = useRef<THREE.Group>(null);
  const { scene } = useGLTF('/models/trophy_cup.glb');

  const model = useMemo(() => {
    return cloneCenteredModel(scene, { transparent: true, renderOrder: 860 });
  }, [scene]);

  useFrame(({ clock }) => {
    if (!ref.current) return;

    const localProgress = THREE.MathUtils.clamp(
      (scrollState.current.progress - passAt) / CHAMPIONS_LEAGUE_SHELF_PASS_DURATION,
      0,
      1,
    );
    const fade = Math.sin(localProgress * Math.PI);
    const ease = localProgress < 0.5
      ? 2 * localProgress * localProgress
      : 1 - Math.pow(-2 * localProgress + 2, 2) / 2;
    const widthPadding = canvasSize.width < 640 ? 84 : 132;
    const direction = index % 2 === 0 ? 1 : -1;
    const fromX = direction * (-canvasSize.width / 2 - widthPadding);
    const toX = direction * (canvasSize.width / 2 + widthPadding);
    const shelfY = canvasSize.width < 640 ? -canvasSize.height * 0.15 : -canvasSize.height * 0.18;
    const arc = Math.sin(localProgress * Math.PI) * (canvasSize.width < 640 ? 34 : 52);
    const laneOffset = lane * canvasSize.height;
    const x = THREE.MathUtils.lerp(fromX, toX, ease);
    const y = shelfY + laneOffset + arc;
    const pointerInfluence = getCanvasPointerInfluence(pointerRef, gl.domElement, x, y, 132);

    ref.current.visible = fade > 0.02;
    ref.current.position.set(x + pointerInfluence.x * 20, y + pointerInfluence.y * 16, 42 + index * 2);
    ref.current.rotation.x = -0.2 + Math.sin(clock.elapsedTime * 1.6 + phase) * 0.18 - pointerInfluence.y * 0.2;
    ref.current.rotation.y = clock.elapsedTime * 1.7 + localProgress * Math.PI * 2 + phase + pointerInfluence.x * 0.28;
    ref.current.rotation.z = (direction * -0.2) + Math.sin(localProgress * Math.PI * 2 + phase) * 0.32 + pointerInfluence.x * 0.1;

    const targetPixels = canvasSize.width < 640 ? 50 : canvasSize.width < 1024 ? 62 : 76;
    const scale = (targetPixels / model.visualSize) * (0.82 + fade * 0.18);
    ref.current.scale.setScalar(scale);
    model.materials.forEach((material) => {
      material.opacity = fade * 0.92;
    });
  });

  return (
    <group ref={ref} renderOrder={860}>
      <primitive object={model.object} />
    </group>
  );
}

