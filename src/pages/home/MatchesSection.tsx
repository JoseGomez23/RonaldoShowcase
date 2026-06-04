import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Icon } from '@iconify/react';
import Canvas from '@/components/ThreeCanvas';
import { COPY, EASE_EXPO, MATCH_LEDGER_ROWS, MATCH_MILESTONES } from './homeData';
import { cloneCenteredModel } from './threeUtils';

gsap.registerPlugin(ScrollTrigger);

function MatchMilestoneBox({ item, index }: { item: typeof MATCH_MILESTONES[number]; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.42 }}
      transition={{ duration: 0.64, ease: EASE_EXPO, delay: index * 0.06 }}
      className="border border-white/10 bg-white/[0.055] p-5 shadow-2xl shadow-black/20 backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">{item.label}</div>
        <Icon icon="mdi:stadium-variant" className="h-5 w-5 text-white/32" />
      </div>
      <div className="mt-4 font-display text-4xl font-bold leading-none tracking-tight text-white sm:text-5xl xl:text-4xl 2xl:text-5xl">
        {item.value}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-white/58 sm:text-sm xl:text-xs 2xl:text-sm">{item.detail}</p>
    </motion.div>
  );
}

export function MatchesSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const fansRef = useRef<HTMLDivElement | null>(null);
  const [stadiumIsNear, setStadiumIsNear] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') {
      setStadiumIsNear(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setStadiumIsNear(entry.isIntersecting),
      { rootMargin: '720px 0px' },
    );

    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const fans = fansRef.current;
    if (!section || !fans) return;

    const ctx = gsap.context(() => {
      gsap.set(fans, {
        autoAlpha: 0,
        yPercent: 42,
        scale: 0.98,
      });

      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.72,
          invalidateOnRefresh: true,
        },
      });

      timeline
        .to(fans, {
          autoAlpha: 1,
          yPercent: 0,
          scale: 1,
          duration: 0.18,
          ease: 'power2.out',
        }, 0.26)
        .to(fans, {
          autoAlpha: 1,
          yPercent: 0,
          scale: 1,
          duration: 0.28,
          ease: 'none',
        }, 0.44)
        .to(fans, {
          autoAlpha: 0,
          yPercent: 34,
          scale: 1.02,
          duration: 0.18,
          ease: 'power2.in',
        }, 0.78);
    }, section);

    ScrollTrigger.refresh();

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="matches"
      ref={sectionRef}
      className="relative z-10 h-[230vh] min-h-[1700px] overflow-visible bg-[#08110d] text-white"
    >
      <div className="sticky top-0 flex min-h-screen items-center overflow-hidden px-4 py-6 sm:px-6 sm:py-7 md:px-10 md:py-8 lg:px-16 xl:px-20">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_28%,rgba(34,197,94,0.16),transparent_34%),radial-gradient(circle_at_78%_24%,rgba(212,175,55,0.18),transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.05),transparent_32%,rgba(0,0,0,0.42))]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(90deg,rgba(255,255,255,0.055)_1px,transparent_1px),linear-gradient(0deg,rgba(255,255,255,0.045)_1px,transparent_1px)] bg-[size:84px_84px]" />

        <div className="relative z-20 mx-auto w-full max-w-7xl pb-[9vh]">
          <div className="mx-auto mb-5 max-w-3xl text-center sm:mb-6 lg:mb-7">
            <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-[#D4AF37] sm:mb-4 sm:text-xs sm:tracking-[0.32em]">Match Archive</div>
            <h2 className="font-display text-3xl font-bold uppercase leading-[0.92] tracking-tight sm:text-5xl lg:text-6xl">
              {COPY.matches.title}
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/64 sm:mt-4 sm:text-base">
              {COPY.matches.subtitle}
            </p>
          </div>

          <div className="grid items-stretch gap-4 xl:grid-cols-[minmax(230px,0.7fr)_minmax(380px,1.18fr)_minmax(230px,0.7fr)]">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
              {MATCH_MILESTONES.slice(0, 2).map((item, index) => (
                <MatchMilestoneBox key={item.label} item={item} index={index} />
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.34 }}
              transition={{ duration: 0.78, ease: EASE_EXPO }}
              className="relative min-h-[300px] overflow-hidden border border-white/10 bg-black/24 shadow-[0_36px_90px_rgba(0,0,0,0.35)] sm:min-h-[360px] lg:min-h-[clamp(320px,42vh,450px)] xl:min-h-[clamp(330px,43vh,470px)]"
            >
              <div className="absolute left-4 top-4 z-20 rounded-full border border-white/10 bg-black/40 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.2em] text-white/68 backdrop-blur-md sm:left-6 sm:top-6 sm:px-4 sm:text-[10px] sm:tracking-[0.28em]">
                Appearance ledger
              </div>
              <div className="absolute left-4 top-16 z-20 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/12 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.2em] text-[#D4AF37] backdrop-blur-md sm:left-auto sm:right-6 sm:top-6 sm:px-4 sm:text-[10px] sm:tracking-[0.28em]">
                12 x 100
              </div>

              <div className="pointer-events-none absolute inset-x-4 bottom-6 top-[58%] z-20 grid grid-cols-6 gap-1.5 sm:inset-x-7 sm:bottom-8 sm:grid-cols-12 sm:gap-2">
                {MATCH_LEDGER_ROWS.map((row) => (
                  <motion.div
                    key={row.label}
                    initial={{ opacity: 0, scaleY: 0.24 }}
                    whileInView={{ opacity: 1, scaleY: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.55, ease: EASE_EXPO, delay: row.delay }}
                    className="flex origin-bottom flex-col justify-end overflow-hidden border border-white/10 bg-white/[0.045]"
                  >
                    <div
                      className="bg-[#D4AF37]/75"
                      style={{ height: `${28 + Number.parseInt(row.label, 10) / 16}%` }}
                    />
                    <div className="px-1 py-2 text-center font-mono text-[9px] tracking-[0.18em] text-white/48">{row.label}</div>
                  </motion.div>
                ))}
              </div>

              <div className="pointer-events-none absolute inset-0 z-10">
                {stadiumIsNear ? (
                  <Canvas
                    orthographic
                    frameloop="always"
                    className="absolute inset-0 h-full w-full"
                    style={{
                      pointerEvents: 'none',
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                    }}
                    camera={{ position: [0, 0, 100], zoom: 1, near: -1000, far: 1000 }}
                    dpr={[0.75, 1]}
                    gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
                    onCreated={({ gl }) => {
                      gl.setClearColor(0x000000, 0);
                      gl.outputColorSpace = THREE.SRGBColorSpace;
                      gl.toneMapping = THREE.ACESFilmicToneMapping;
                      gl.toneMappingExposure = 1.05;
                    }}
                  >
                    <Suspense fallback={null}>
                      <MatchesStadiumScene />
                    </Suspense>
                  </Canvas>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="h-16 w-16 animate-spin rounded-full border border-white/10 border-t-[#D4AF37]" />
                  </div>
                )}
              </div>
            </motion.div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
              {MATCH_MILESTONES.slice(2).map((item, index) => (
                <MatchMilestoneBox key={item.label} item={item} index={index + 2} />
              ))}
            </div>
          </div>
        </div>

        <div
          ref={fansRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-50 flex justify-center overflow-visible"
        >
          <div className="fans-crowd-pulse relative w-[148vw] max-w-none opacity-55 mix-blend-screen sm:w-[136vw] lg:w-[124vw] xl:w-[116vw]">
            <img
              src="/images/fans.png"
              alt=""
              loading="lazy"
              draggable={false}
              className="relative z-10 h-auto w-full max-w-none select-none object-contain drop-shadow-[0_-18px_44px_rgba(0,0,0,0.5)]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function MatchesStadiumScene() {
  const { camera, size, invalidate } = useThree();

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
      <ambientLight intensity={1.15} />
      <hemisphereLight args={['#eaffda', '#07110c', 1.3]} />
      <directionalLight position={[-260, 240, 360]} intensity={2.5} color="#fff2bf" />
      <directionalLight position={[240, -140, 260]} intensity={0.85} color="#ffffff" />
      <Environment preset="city" />
      <MatchesStadiumModel />
    </>
  );
}

function MatchesStadiumModel() {
  const { size } = useThree();
  const ref = useRef<THREE.Group>(null);
  const { scene } = useGLTF('/models/low_quality_soccer_stadium.glb');

  const model = useMemo(() => {
    return cloneCenteredModel(scene, { renderOrder: 500, doubleSide: true });
  }, [scene]);

  useFrame(({ clock }) => {
    if (!ref.current) return;

    const targetPixels = Math.min(size.width * 1.18, size.height * 0.82);
    const scale = targetPixels / model.visualSize;

    ref.current.scale.setScalar(scale);
    ref.current.position.set(0, size.height * 0.06, 18);
    ref.current.rotation.x = -0.48;
    ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.34) * 0.22;
    ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.22) * 0.025;
  });

  return (
    <group ref={ref} renderOrder={500}>
      <primitive object={model.object} />
    </group>
  );
}

