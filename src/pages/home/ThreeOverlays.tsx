import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Float, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Canvas from '@/components/ThreeCanvas';
import { createSeparatedBallonDorModel, cloneCenteredModel, getBallonDorJourneyMuteAmount, getBallonDorJourneyMutedBounds, lerpAngle } from './threeUtils';
import type { BallonDorJourneyMutedBounds } from './threeUtils';

const BALLON_DOR_FALLBACK_IMAGE = "/images/ballon%20d%27or.png";

function BallonDor() {
  const ref = useRef<THREE.Group>(null!);
  const { scene } = useGLTF('/models/ballon_dor.glb');
  const model = useMemo(() => {
    return cloneCenteredModel(scene, {
      transparent: true,
      renderOrder: 0,
      doubleSide: true,
    });
  }, [scene]);
  
  useFrame((state) => {
    if (!ref.current) return;

    const heroProgress = THREE.MathUtils.clamp(window.scrollY / Math.max(1, window.innerHeight), 0, 1.4);
    const fade = 1 - THREE.MathUtils.smoothstep(heroProgress, 0.58, 1.12);

    ref.current.visible = fade > 0.02;
    ref.current.rotation.y = heroProgress * Math.PI * 2.4 + state.clock.elapsedTime * 0.1;
    ref.current.rotation.x = heroProgress * Math.PI * 0.8;
    ref.current.rotation.z = 0;
    ref.current.position.x = 0;
    ref.current.position.y = Math.sin(heroProgress * Math.PI * 2) * 0.5 - 0.82;
    ref.current.scale.setScalar(1 + (1 - fade) * 0.16);

    model.materials.forEach((material) => {
      material.opacity = fade * 0.82;
    });
  });

  return (
    <group ref={ref}>
      <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.5}>
        <primitive object={model.object} scale={1} />
      </Float>
    </group>
  );
}

useGLTF.preload('/models/ballon_dor.glb');

useGLTF.preload('/models/trophy_cup.glb');
useGLTF.preload('/models/jabulani.glb');

export function GlobalJabulaniOverlay() {
  const [isPointerActive, setIsPointerActive] = useState(false);
  const isPointerActiveRef = useRef(false);
  const idleTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const showPointer = () => {
      if (!isPointerActiveRef.current) {
        isPointerActiveRef.current = true;
        setIsPointerActive(true);
      }

      if (idleTimeoutRef.current !== null) {
        window.clearTimeout(idleTimeoutRef.current);
      }

      idleTimeoutRef.current = window.setTimeout(() => {
        isPointerActiveRef.current = false;
        setIsPointerActive(false);
      }, 1800);
    };

    window.addEventListener('pointermove', showPointer, { passive: true });

    return () => {
      window.removeEventListener('pointermove', showPointer);

      if (idleTimeoutRef.current !== null) {
        window.clearTimeout(idleTimeoutRef.current);
      }
    };
  }, []);

  if (!isPointerActive) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[60]"
      style={{ isolation: 'isolate', position: 'fixed', inset: 0, zIndex: 9999 }}
      aria-hidden="true"
    >
      <div className="absolute inset-0 z-[2]">
        <Canvas
          orthographic
          frameloop="always"
          style={{ pointerEvents: 'none' }}
          camera={{ position: [0, 0, 100], zoom: 1, near: -1000, far: 1000 }}
          dpr={[0.5, 0.85]}
          gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.setClearColor(0x000000, 0);
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.12;
          }}
        >
          <Suspense fallback={null}>
            <ambientLight intensity={1.15} />
            <hemisphereLight args={['#fff8df', '#1b1b20', 1.1]} />
            <directionalLight position={[-180, 220, 300]} intensity={1.8} color="#fff2c8" />
            <directionalLight position={[220, -140, 260]} intensity={0.7} color="#ffffff" />
            <JabulaniPointerFollower />
          </Suspense>
        </Canvas>
      </div>
    </div>
  );
}

function JabulaniPointerFollower() {
  const { camera, size } = useThree();
  const ref = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0, visible: false });
  const current = useRef({ x: 0, y: 0, opacity: 0 });
  const { scene } = useGLTF('/models/jabulani.glb');

  const model = useMemo(() => {
    return cloneCenteredModel(scene, {
      disableDepth: true,
      transparent: true,
      renderOrder: 1200,
    });
  }, [scene]);

  useLayoutEffect(() => {
    if (camera instanceof THREE.OrthographicCamera) {
      camera.left = -size.width / 2;
      camera.right = size.width / 2;
      camera.top = size.height / 2;
      camera.bottom = -size.height / 2;
      camera.updateProjectionMatrix();
    }

    const syncPointer = (event: PointerEvent) => {
      pointer.current.visible = true;
      pointer.current.x = event.clientX - size.width / 2;
      pointer.current.y = size.height / 2 - event.clientY;
    };

    const hidePointer = () => {
      pointer.current.visible = false;
    };

    window.addEventListener('pointermove', syncPointer, { passive: true });
    window.addEventListener('pointerleave', hidePointer);
    window.addEventListener('blur', hidePointer);

    return () => {
      window.removeEventListener('pointermove', syncPointer);
      window.removeEventListener('pointerleave', hidePointer);
      window.removeEventListener('blur', hidePointer);
    };
  }, [camera, size.width, size.height]);

  useFrame(({ clock }) => {
    if (!ref.current) return;

    const targetX = pointer.current.x;
    const targetY = pointer.current.y;
    const targetOpacity = pointer.current.visible ? 1 : 0;

    current.current.x = THREE.MathUtils.lerp(current.current.x, targetX, 0.13);
    current.current.y = THREE.MathUtils.lerp(current.current.y, targetY, 0.13);
    current.current.opacity = THREE.MathUtils.lerp(current.current.opacity, targetOpacity, 0.16);

    ref.current.visible = current.current.opacity > 0.025;
    ref.current.position.set(current.current.x, current.current.y, 140);
    ref.current.rotation.x = clock.elapsedTime * 1.45;
    ref.current.rotation.y = clock.elapsedTime * 1.85;
    ref.current.rotation.z = clock.elapsedTime * 1.25;

    const cursorPixels = size.width < 640 ? 34 : size.width < 1024 ? 44 : 54;
    ref.current.scale.setScalar(cursorPixels / model.visualSize);

    model.materials.forEach((material) => {
      material.opacity = current.current.opacity * 0.92;
    });
  });

  return (
    <group ref={ref} renderOrder={1200}>
      <primitive object={model.object} />
    </group>
  );
}

export function GlobalBallonDorJourneyOverlay() {
  const finalTextRef = useRef<HTMLDivElement | null>(null);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[42]"
      style={{ isolation: 'isolate', position: 'fixed', inset: 0, zIndex: 42 }}
      aria-hidden="true"
    >
      <Canvas
        orthographic
        frameloop="always"
        fallback={<BallonDorFinalWebGlFallback />}
        style={{ pointerEvents: 'none' }}
        camera={{ position: [0, 0, 100], zoom: 1, near: -1000, far: 1000 }}
        dpr={[0.65, 1]}
        gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.22;
        }}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={1.12} />
          <hemisphereLight args={['#fff4c4', '#14110b', 1.22]} />
          <directionalLight position={[-220, 260, 380]} intensity={2.6} color="#ffe6a0" />
          <directionalLight position={[260, -140, 260]} intensity={0.8} color="#ffffff" />
          <Environment preset="studio" />
          <CinematicBallonDorJourney finalTextRef={finalTextRef} />
        </Suspense>
      </Canvas>

      <div
        ref={finalTextRef}
        style={{ opacity: 0, transform: 'translateY(28px)', filter: 'blur(10px)' }}
        className="pointer-events-none absolute left-6 top-24 z-20 max-w-[16rem] sm:left-10 sm:top-28 md:left-14 lg:left-20"
      >
        <div className="mt-3 font-display text-4xl font-bold uppercase leading-[0.88] tracking-tight text-white sm:text-6xl lg:text-7xl">
          CR7
        </div>
        <div className="mt-2 font-display text-2xl font-bold uppercase leading-none tracking-tight text-[#D4AF37] sm:text-4xl">
          "El bicho SIUUUU"
        </div>
        <div className="mt-2 font-display text-xl font-bold uppercase leading-none tracking-tight text-white sm:text-3xl">
          A tribute for one of the best players in history
        </div>
      </div>
    </div>
  );
}

function BallonDorFinalWebGlFallback() {
  const [fallbackState, setFallbackState] = useState({
    opacity: 0,
    scale: 0.82,
    y: 80,
  });

  useEffect(() => {
    let frameId: number | null = null;

    const updateFallback = () => {
      frameId = null;

      const section = document.getElementById('ballon-assembly');
      if (!section) {
        setFallbackState({ opacity: 0, scale: 0.82, y: 80 });
        return;
      }

      const rect = section.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const sectionTop = rect.top + window.scrollY;
      const scrollRange = Math.max(1, section.offsetHeight - viewportHeight);
      const progress = THREE.MathUtils.clamp((window.scrollY - sectionTop) / scrollRange, 0, 1);
      const entry = THREE.MathUtils.smoothstep(viewportHeight - rect.top, viewportHeight * 0.16, viewportHeight * 0.86);
      const exit = 1 - THREE.MathUtils.smoothstep(progress, 0.88, 0.98);
      const opacity = entry * exit;
      const scale = 0.82 + THREE.MathUtils.smoothstep(progress, 0.04, 0.52) * 0.18;
      const y = (1 - entry) * 80 - THREE.MathUtils.smoothstep(progress, 0.82, 1) * 58;

      setFallbackState({ opacity, scale, y });
    };

    const scheduleUpdate = () => {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(updateFallback);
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
    <div className="pointer-events-none fixed inset-0 z-[42]" aria-hidden="true">
      <img
        src={BALLON_DOR_FALLBACK_IMAGE}
        alt=""
        draggable={false}
        className="absolute left-1/2 top-1/2 w-[min(74vw,560px)] max-w-none -translate-x-1/2 object-contain drop-shadow-[0_42px_70px_rgba(0,0,0,0.7)]"
        style={{
          opacity: fallbackState.opacity,
          transform: `translate(-50%, calc(-48% + ${fallbackState.y}px)) scale(${fallbackState.scale})`,
        }}
      />
    </div>
  );
}

function CinematicBallonDorJourney({
  finalTextRef,
}: {
  finalTextRef: React.RefObject<HTMLDivElement>;
}) {
  const { camera, size } = useThree();
  const ballRef = useRef<THREE.Group>(null);
  const baseRef = useRef<THREE.Group>(null);
  const finalBoundsRef = useRef({ top: 0, height: 0, fallback: true });
  const conquestsBoundsRef = useRef<BallonDorJourneyMutedBounds | null>(null);
  const mutedBoundsRef = useRef<BallonDorJourneyMutedBounds[]>([]);
  const nextBoundsUpdateRef = useRef(0);
  const { scene } = useGLTF('/models/ballon_dor.glb');

  const model = useMemo(() => {
    return createSeparatedBallonDorModel(scene, {
      disableDepth: false,
      transparent: true,
      renderOrder: 1350,
    });
  }, [scene]);

  useLayoutEffect(() => {
    if (!(camera instanceof THREE.OrthographicCamera)) return;

    camera.left = -size.width / 2;
    camera.right = size.width / 2;
    camera.top = size.height / 2;
    camera.bottom = -size.height / 2;
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  useEffect(() => {
    const updateJourneyBounds = () => {
      const finalSection = document.getElementById('ballon-assembly');

      if (!finalSection) {
        finalBoundsRef.current = { top: 0, height: 0, fallback: true };
      } else {
        finalBoundsRef.current = {
          top: finalSection.getBoundingClientRect().top + window.scrollY,
          height: finalSection.offsetHeight,
          fallback: false,
        };
      }

      const conquestsSection = document.getElementById('clubs');
      conquestsBoundsRef.current = conquestsSection
        ? {
          top: conquestsSection.getBoundingClientRect().top + window.scrollY,
          bottom: conquestsSection.getBoundingClientRect().top + window.scrollY + conquestsSection.offsetHeight,
        }
        : null;
      mutedBoundsRef.current = getBallonDorJourneyMutedBounds();
    };

    updateJourneyBounds();
    window.addEventListener('resize', updateJourneyBounds);
    window.addEventListener('load', updateJourneyBounds);
    ScrollTrigger.addEventListener('refresh', updateJourneyBounds);

    return () => {
      window.removeEventListener('resize', updateJourneyBounds);
      window.removeEventListener('load', updateJourneyBounds);
      ScrollTrigger.removeEventListener('refresh', updateJourneyBounds);
    };
  }, []);

  useFrame(({ clock }) => {
    if (!ballRef.current || !baseRef.current) return;

    const documentElement = document.documentElement;
    const scrollY = window.scrollY || documentElement.scrollTop;
    const maxScroll = Math.max(1, documentElement.scrollHeight - window.innerHeight);
    if (clock.elapsedTime > nextBoundsUpdateRef.current) {
      const finalSection = document.getElementById('ballon-assembly');
      if (finalSection) {
        finalBoundsRef.current = {
          top: finalSection.getBoundingClientRect().top + window.scrollY,
          height: finalSection.offsetHeight,
          fallback: false,
        };
      }
      const conquestsSection = document.getElementById('clubs');
      conquestsBoundsRef.current = conquestsSection
        ? {
          top: conquestsSection.getBoundingClientRect().top + window.scrollY,
          bottom: conquestsSection.getBoundingClientRect().top + window.scrollY + conquestsSection.offsetHeight,
        }
        : null;
      mutedBoundsRef.current = getBallonDorJourneyMutedBounds();
      nextBoundsUpdateRef.current = clock.elapsedTime + 1.2;
    }

    const viewportHeight = window.innerHeight;
    const finalSectionTop = finalBoundsRef.current.fallback ? maxScroll * 0.86 : finalBoundsRef.current.top;
    const finalScrollableDistance = finalBoundsRef.current.fallback
      ? viewportHeight * 2.85
      : Math.max(1, finalBoundsRef.current.height - viewportHeight);
    const finalCaptureStart = Math.max(viewportHeight * 1.2, finalSectionTop - viewportHeight * 0.78);
    const travelEnd = Math.max(viewportHeight * 1.5, finalCaptureStart);
    const finalRawProgress = THREE.MathUtils.clamp(
      (scrollY - finalSectionTop) / Math.max(1, finalScrollableDistance),
      0,
      1,
    );
    const finalCapture = THREE.MathUtils.smoothstep(
      scrollY,
      finalCaptureStart,
      finalSectionTop + viewportHeight * 0.18,
    );
    const finalCalm = THREE.MathUtils.smoothstep(
      scrollY,
      finalCaptureStart - viewportHeight * 0.52,
      finalSectionTop - viewportHeight * 0.08,
    );
    const calmDrift = 1 - finalCalm * 0.72;
    const calmBurst = 1 - finalCalm * 0.92;
    const assemble = THREE.MathUtils.smoothstep(
      scrollY,
      finalCaptureStart,
      finalSectionTop + finalScrollableDistance * 0.68,
    );
    const settle = THREE.MathUtils.smoothstep(finalRawProgress, 0.64, 0.86);
    const textReveal = THREE.MathUtils.smoothstep(finalRawProgress, 0.72, 0.96);
    const afterFinalFade = finalBoundsRef.current.fallback
      ? 1
      : 1 - THREE.MathUtils.smoothstep(
        scrollY,
        finalSectionTop + finalScrollableDistance + viewportHeight * 0.14,
        finalSectionTop + finalScrollableDistance + viewportHeight * 0.58,
      );
    const start = viewportHeight * 0.74;
    const intro = THREE.MathUtils.smoothstep(scrollY, start, start + viewportHeight * 0.58);
    const travelProgress = THREE.MathUtils.clamp((scrollY - start) / Math.max(1, travelEnd - start), 0, 1);
    const muteAmount = getBallonDorJourneyMuteAmount(scrollY, window.innerHeight, mutedBoundsRef.current);
    const muteEase = THREE.MathUtils.smoothstep(muteAmount, 0, 1);
    const muteFade = 1 - THREE.MathUtils.smoothstep(muteAmount, 0.72, 0.98);
    const conquestsPresence = conquestsBoundsRef.current
      ? getBallonDorJourneyMuteAmount(scrollY, window.innerHeight, [conquestsBoundsRef.current])
      : 0;
    const conquestsEase = THREE.MathUtils.smoothstep(conquestsPresence, 0, 1);
    const opacity = intro * muteFade * afterFinalFade;

    const orbitX = Math.sin(travelProgress * Math.PI * 5.2) * size.width * 0.34
      + Math.sin(travelProgress * Math.PI * 13.4) * size.width * 0.045;
    const orbitY = Math.cos(travelProgress * Math.PI * 4.1 + 0.55) * size.height * 0.23
      + Math.sin(travelProgress * Math.PI * 9.7) * size.height * 0.045;
    const baseEntryX = THREE.MathUtils.lerp(0, orbitX, intro);
    const baseEntryY = THREE.MathUtils.lerp(-size.height * 0.04, orbitY, intro);
    const conquestsFocusX = Math.sin(travelProgress * Math.PI * 3.6 + 0.35) * size.width * 0.27;
    const conquestsFocusY = Math.cos(travelProgress * Math.PI * 2.8 + 0.8) * size.height * 0.17;
    const entryX = THREE.MathUtils.lerp(baseEntryX, conquestsFocusX, conquestsEase * 0.48);
    const entryY = THREE.MathUtils.lerp(baseEntryY, conquestsFocusY, conquestsEase * 0.42);
    const pulse = Math.pow(Math.sin(travelProgress * Math.PI * 4.2), 2);
    const burstEvents = [
      { at: 0.2, piece: 'ball', direction: -1, vertical: 1 },
      { at: 0.5, piece: 'base', direction: 1, vertical: -1 },
      { at: 0.76, piece: 'ball', direction: 1, vertical: -1 },
    ] as const;
    const burstState = burstEvents.reduce(
      (current, event) => {
        const distance = Math.abs(travelProgress - event.at);
        const local = THREE.MathUtils.clamp(1 - distance / 0.15, 0, 1);
        const amount = THREE.MathUtils.smoothstep(local, 0, 1) * (1 - finalCapture) * calmBurst;

        return amount > current.amount ? { ...event, amount } : current;
      },
      { at: 0, piece: 'ball' as const, direction: 1, vertical: 1, amount: 0 },
    );
    const burst = burstState.amount;
    const split = Math.max(
      pulse * 0.11 * (1 - finalCapture) * calmDrift,
      burst * 0.58,
      muteEase * 0.86,
      conquestsEase * 0.24,
    );
    const sizePixels = size.width < 640 ? 66 : size.width < 1024 ? 82 : 104;
    const travelScale = (sizePixels / model.visualSize) * (0.78 + intro * 0.22) * (1 + conquestsEase * 0.18);
    const finalPixels = size.width < 640 ? 300 : size.width < 1024 ? 405 : 540;
    const finalScale = (finalPixels / model.visualSize) * (0.9 + settle * 0.08);
    const scale = THREE.MathUtils.lerp(travelScale, finalScale, finalCapture);
    const joinedTilt = Math.sin(clock.elapsedTime * 0.9 + travelProgress * Math.PI * 4) * 0.1 * calmDrift;
    const ballDrift = Math.sin(clock.elapsedTime * 1.35 + travelProgress * Math.PI * 8) * split * 32 * calmDrift;
    const baseDrift = Math.cos(clock.elapsedTime * 1.15 + travelProgress * Math.PI * 6) * split * 26 * calmDrift;
    const ballGap = (size.width < 640 ? 38 : 64) * split;
    const baseGap = (size.width < 640 ? 30 : 52) * split;
    const ballBurstX = burstState.piece === 'ball' ? burstState.direction * burst * size.width * 0.58 : 0;
    const baseBurstX = burstState.piece === 'base' ? burstState.direction * burst * size.width * 0.56 : 0;
    const ballBurstY = burstState.piece === 'ball' ? burstState.vertical * burst * size.height * 0.16 : 0;
    const baseBurstY = burstState.piece === 'base' ? burstState.vertical * burst * size.height * 0.14 : 0;
    const muteSideTravel = muteEase * (size.width * 0.72 + sizePixels * 2.6);
    const muteLift = Math.sin(muteEase * Math.PI) * (size.height < 720 ? 24 : 38);
    const finalCenterY = size.height < 700 ? -18 : -8;
    const finalBallX = THREE.MathUtils.lerp(-size.width * 0.28, 0, assemble);
    const finalBaseX = THREE.MathUtils.lerp(size.width * 0.31, 0, assemble);
    const finalBallY = finalCenterY + Math.sin(assemble * Math.PI) * size.height * 0.065 + Math.sin(clock.elapsedTime * 1.25) * 8 * settle;
    const finalBaseY = finalCenterY - Math.sin(assemble * Math.PI) * size.height * 0.032;
    const travelBallX = entryX + ballDrift + ballBurstX - muteSideTravel;
    const travelBallY = entryY + ballGap + ballBurstY + muteLift;
    const travelBaseX = entryX - baseDrift + baseBurstX + muteSideTravel;
    const travelBaseY = entryY - baseGap + baseBurstY - muteLift * 0.7;
    const ballX = THREE.MathUtils.lerp(travelBallX, finalBallX, finalCapture);
    const ballY = THREE.MathUtils.lerp(travelBallY, finalBallY, finalCapture);
    const baseX = THREE.MathUtils.lerp(travelBaseX, finalBaseX, finalCapture);
    const baseY = THREE.MathUtils.lerp(travelBaseY, finalBaseY, finalCapture);
    const calmBallRotation = {
      x: clock.elapsedTime * 0.12 + travelProgress * Math.PI * 1.6,
      y: clock.elapsedTime * 0.18 + travelProgress * Math.PI * 2.2,
      z: joinedTilt * 0.5 - muteEase * 0.32,
    };
    const calmBaseRotation = {
      x: -0.12 + joinedTilt * 0.3,
      y: clock.elapsedTime * 0.12 + travelProgress * Math.PI * 1.4,
      z: -joinedTilt * 0.5 + muteEase * 0.28,
    };
    const travelBallRotation = {
      x: lerpAngle(
        clock.elapsedTime * 0.72 + travelProgress * Math.PI * 7 + burst * Math.PI * 1.9,
        calmBallRotation.x,
        finalCalm,
      ),
      y: lerpAngle(
        clock.elapsedTime * 1.1 + travelProgress * Math.PI * 10 + burst * Math.PI * 2.4,
        calmBallRotation.y,
        finalCalm,
      ),
      z: lerpAngle(joinedTilt + burstState.direction * burst * 1.05 - muteEase * 0.55, calmBallRotation.z, finalCalm),
    };
    const travelBaseRotation = {
      x: lerpAngle(-0.16 + joinedTilt * 0.5 - burst * 1.05, calmBaseRotation.x, finalCalm),
      y: lerpAngle(
        clock.elapsedTime * 0.64 + travelProgress * Math.PI * 5 - split * 0.34 - burst * Math.PI * 1.6,
        calmBaseRotation.y,
        finalCalm,
      ),
      z: lerpAngle(-joinedTilt - burstState.direction * burst * 0.95 + muteEase * 0.48, calmBaseRotation.z, finalCalm),
    };
    const finalBallRotation = {
      x: THREE.MathUtils.lerp(-0.28, 0.08 + Math.sin(clock.elapsedTime * 0.45) * 0.025, assemble),
      y: THREE.MathUtils.lerp(-Math.PI * 0.18, clock.elapsedTime * 0.045, assemble),
      z: THREE.MathUtils.lerp(-0.08, 0, assemble),
    };
    const finalBaseRotation = {
      x: THREE.MathUtils.lerp(0.18, -0.08, assemble),
      y: THREE.MathUtils.lerp(Math.PI * 0.22, clock.elapsedTime * 0.03, assemble),
      z: THREE.MathUtils.lerp(0.08, 0, assemble),
    };

    ballRef.current.visible = opacity > 0.025;
    baseRef.current.visible = opacity > 0.025;

    ballRef.current.position.set(ballX, ballY, 150);
    baseRef.current.position.set(baseX, baseY, 148);

    ballRef.current.scale.setScalar(scale);
    baseRef.current.scale.setScalar(scale);

    ballRef.current.rotation.set(
      lerpAngle(travelBallRotation.x, finalBallRotation.x, finalCapture),
      lerpAngle(travelBallRotation.y, finalBallRotation.y, finalCapture),
      lerpAngle(travelBallRotation.z, finalBallRotation.z, finalCapture),
    );
    baseRef.current.rotation.set(
      lerpAngle(travelBaseRotation.x, finalBaseRotation.x, finalCapture),
      lerpAngle(travelBaseRotation.y, finalBaseRotation.y, finalCapture),
      lerpAngle(travelBaseRotation.z, finalBaseRotation.z, finalCapture),
    );

    model.materials.forEach((material) => {
      material.opacity = opacity * (0.82 + conquestsEase * 0.14);
    });

    if (finalTextRef.current) {
      const visibleTextReveal = textReveal * afterFinalFade;

      finalTextRef.current.style.opacity = `${visibleTextReveal}`;
      finalTextRef.current.style.transform = `translateY(${(1 - visibleTextReveal) * 28}px)`;
      finalTextRef.current.style.filter = `blur(${(1 - visibleTextReveal) * 10}px)`;
    }
  });

  return (
    <>
      <group ref={baseRef} renderOrder={1350}>
        <primitive object={model.base} />
      </group>
      <group ref={ballRef} renderOrder={1360}>
        <primitive object={model.ball} />
      </group>
    </>
  );
}

export function Scene() {
  return (
    <>
      <Environment preset="city" />
      <ambientLight intensity={0.2} />
      <directionalLight position={[5, 5, 5]} intensity={1.5} color="#ffffff" />
      <directionalLight position={[-5, -5, -5]} intensity={0.5} color="#D4AF37" />
      <BallonDor />
    </>
  );
}

