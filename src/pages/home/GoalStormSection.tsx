import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Canvas from '@/components/ThreeCanvas';
import { COPY, EASE_EXPO } from './homeData';
import { CanvasPointerRef, cloneCenteredModel, getCanvasPointerInfluence, useCanvasPointer } from './threeUtils';

gsap.registerPlugin(ScrollTrigger);

const GOAL_DIGIT_PATTERNS: Record<string, string[]> = {
  '9': [
    '11111',
    '10001',
    '10001',
    '11111',
    '00001',
    '00001',
    '11111',
  ],
  '0': [
    '11111',
    '10001',
    '10001',
    '10001',
    '10001',
    '10001',
    '11111',
  ],
  '5': [
    '11111',
    '10000',
    '10000',
    '11111',
    '00001',
    '00001',
    '11111',
  ],
  '+': [
    '00000',
    '00100',
    '00100',
    '11111',
    '00100',
    '00100',
    '00000',
  ],
};

type GoalBallConfig = {
  targetX: number;
  targetY: number;
  startX: number;
  startY: number;
  delay: number;
  arc: number;
  drift: number;
  phase: number;
  z: number;
  pixels: number;
};

type InstancedJabulaniAsset = {
  geometry: THREE.BufferGeometry;
  material: THREE.Material | THREE.Material[];
  visualSize: number;
};

function seededFraction(seed: number) {
  return THREE.MathUtils.euclideanModulo(Math.sin(seed * 127.1 + 311.7) * 43758.5453, 1);
}

function createGoalBallLayout(width: number, height: number): GoalBallConfig[] {
  const chars = ['9', '5', '0', '+'];
  const glyphWidth = 5;
  const glyphHeight = 7;
  const glyphGap = width < 640 ? 1 : 2;
  const totalColumns = chars.length * glyphWidth + (chars.length - 1) * glyphGap;
  const unit = THREE.MathUtils.clamp(
    Math.min((width * 0.9) / totalColumns, (height * 0.44) / glyphHeight),
    width < 640 ? 10.5 : 16,
    width < 640 ? 17 : 31,
  );
  const balls: GoalBallConfig[] = [];
  let cursor = 0;

  chars.forEach((char, charIndex) => {
    const pattern = GOAL_DIGIT_PATTERNS[char];

    pattern.forEach((row, rowIndex) => {
      [...row].forEach((cell, columnIndex) => {
        if (cell !== '1') return;

        const index = balls.length;
        const noiseA = seededFraction(index + charIndex * 17 + 1);
        const noiseB = seededFraction(index + charIndex * 29 + 8);
        const noiseC = seededFraction(index + charIndex * 41 + 13);
        const targetX = (cursor + columnIndex - totalColumns / 2 + 0.5) * unit + (noiseA - 0.5) * unit * 0.18;
        const targetY = (glyphHeight / 2 - rowIndex - 0.5) * unit + (noiseB - 0.5) * unit * 0.16;

        balls.push({
          targetX,
          targetY,
          startX: targetX + (noiseB - 0.5) * width * 0.88,
          startY: -height / 2 - 70 - noiseC * height * 0.34,
          delay: index / 72,
          arc: (height < 720 ? 150 : 230) + noiseA * (height < 720 ? 90 : 150),
          drift: (noiseA - 0.5) * width * 0.38,
          phase: noiseC * Math.PI * 2,
          z: -12 + noiseB * 52,
          pixels: unit * (width < 640 ? 0.94 : 0.88),
        });
      });
    });

    cursor += glyphWidth + glyphGap;
  });

  return balls;
}

function createInstancedJabulaniAsset(scene: THREE.Group): InstancedJabulaniAsset {
  let sourceMesh: THREE.Mesh | null = null;
  const cloned = scene.clone(true);

  cloned.updateWorldMatrix(true, true);
  cloned.traverse((child) => {
    if (!sourceMesh && (child as THREE.Mesh).isMesh) {
      sourceMesh = child as THREE.Mesh;
    }
  });

  if (!sourceMesh) {
    return {
      geometry: new THREE.SphereGeometry(1, 32, 16),
      material: new THREE.MeshStandardMaterial({
        color: '#f5f1df',
        roughness: 0.48,
        metalness: 0.08,
      }),
      visualSize: 2,
    };
  }

  sourceMesh.updateWorldMatrix(true, false);
  const geometry = sourceMesh.geometry.clone();
  geometry.applyMatrix4(sourceMesh.matrixWorld);
  geometry.computeBoundingBox();

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  geometry.boundingBox?.getCenter(center);
  geometry.translate(-center.x, -center.y, -center.z);
  geometry.computeBoundingBox();
  geometry.boundingBox?.getSize(size);

  const material = Array.isArray(sourceMesh.material)
    ? sourceMesh.material.map((item) => item.clone())
    : sourceMesh.material.clone();
  const materials = Array.isArray(material) ? material : [material];

  materials.forEach((item) => {
    item.transparent = true;
    item.opacity = 0.98;
    item.depthWrite = false;
    item.needsUpdate = true;
  });

  return {
    geometry,
    material,
    visualSize: Math.max(size.x, size.y, size.z, 0.001),
  };
}

export function GoalStormSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const introRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const [stormIsActive, setStormIsActive] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') {
      setStormIsActive(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setStormIsActive(entry.isIntersecting),
      { rootMargin: '360px 0px' },
    );

    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      gsap.set(textRef.current, { autoAlpha: 0, y: 44, scale: 0.94 });
      gsap.set(progressRef.current, { scaleX: 0, transformOrigin: 'left center' });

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
        .to(progressRef.current, { scaleX: 1, duration: 1, ease: 'none' }, 0)
        .to(introRef.current, { autoAlpha: 0, y: -30, duration: 0.18, ease: 'power2.out' }, 0.16)
        .to(textRef.current, { autoAlpha: 1, y: 0, scale: 1, duration: 0.18, ease: 'power2.out' }, 0.78);
    }, section);

    ScrollTrigger.refresh();

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="goals"
      ref={sectionRef}
      className="relative z-10 h-[430vh] min-h-[2700px] overflow-visible bg-[#06130f] text-white"
    >
      <div className="sticky top-0 h-screen min-h-[620px] overflow-hidden px-4 py-14 sm:min-h-[700px] sm:px-6 sm:py-20 md:px-12 lg:px-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(212,175,55,0.16),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.05),transparent_30%,rgba(0,0,0,0.34))]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(90deg,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(0deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:96px_96px]" />
        <div className="pointer-events-none absolute left-1/2 top-[58%] h-[42vw] max-h-[560px] min-h-[280px] w-[82vw] max-w-6xl -translate-x-1/2 rounded-[50%] border border-white/10" />
        <div className="pointer-events-none absolute left-1/2 top-[58%] h-px w-[82vw] max-w-6xl -translate-x-1/2 bg-white/10" />

        <div ref={introRef} className="relative z-20 max-w-xl">
          <div className="mb-4 font-mono text-[10px] uppercase tracking-[0.24em] text-[#D4AF37] sm:mb-5 sm:text-xs sm:tracking-[0.32em]">Goal Storm</div>
          <h2 className="font-display text-3xl font-bold uppercase leading-[0.92] tracking-tight sm:text-6xl lg:text-7xl">
            Every finish, counted in motion.
          </h2>
          <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/66 sm:mt-6 sm:text-lg">
            The ball keeps rising, falling, and returning to the number that defined an era.
          </p>
        </div>

        <div className="pointer-events-none absolute inset-0 z-10">
          {stormIsActive && (
            <Canvas
              orthographic
              frameloop="always"
              style={{ pointerEvents: 'none' }}
              camera={{ position: [0, 0, 160], zoom: 1, near: -1000, far: 1000 }}
              dpr={[0.75, 1]}
              gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
              onCreated={({ gl }) => {
                gl.setClearColor(0x000000, 0);
                gl.outputColorSpace = THREE.SRGBColorSpace;
                gl.toneMapping = THREE.ACESFilmicToneMapping;
                gl.toneMappingExposure = 1.08;
              }}
            >
              <Suspense fallback={null}>
                <GoalStormScene triggerRef={sectionRef} />
              </Suspense>
            </Canvas>
          )}
        </div>

        <div ref={textRef} className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center px-6 text-center">
          <div>
            <div className="font-display text-[4.8rem] font-bold leading-none tracking-tight text-[#D4AF37] sm:text-[10rem] lg:text-[15rem]">
              950+
            </div>
            <p className="mx-auto mt-5 max-w-xl font-mono text-xs uppercase tracking-[0.32em] text-white/72 sm:text-sm">
              Career goals and counting
            </p>
          </div>
        </div>

        <div className="absolute bottom-8 left-6 right-6 z-30 h-1 overflow-hidden rounded-full bg-white/10 md:left-12 md:right-12 lg:left-24 lg:right-24">
          <div ref={progressRef} className="h-full w-full origin-left bg-[#D4AF37]" />
        </div>
      </div>
    </section>
  );
}

function GoalStormScene({ triggerRef }: { triggerRef: React.RefObject<HTMLElement> }) {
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
        scrub: 0.72,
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
      <ambientLight intensity={1.25} />
      <hemisphereLight args={['#fff7df', '#07130f', 1.05]} />
      <directionalLight position={[-160, 220, 360]} intensity={2.25} color="#fff1bd" />
      <directionalLight position={[240, -120, 220]} intensity={0.62} color="#ffffff" />
      <Environment preset="studio" />
      <GoalStormBalls scrollState={scrollState} canvasSize={size} pointerRef={pointerRef} />
    </>
  );
}

function GoalStormBalls({
  scrollState,
  canvasSize,
  pointerRef,
}: {
  scrollState: React.MutableRefObject<{ progress: number }>;
  canvasSize: { width: number; height: number };
  pointerRef: CanvasPointerRef;
}) {
  const { gl } = useThree();
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const { scene } = useGLTF('/models/jabulani.glb');
  const asset = useMemo(() => createInstancedJabulaniAsset(scene), [scene]);
  const balls = useMemo(() => createGoalBallLayout(canvasSize.width, canvasSize.height), [canvasSize.width, canvasSize.height]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const progress = scrollState.current.progress;
    const time = clock.elapsedTime;

    balls.forEach((ball, index) => {
      const launchStart = 0.04 + ball.delay * 0.2;
      const launchProgress = THREE.MathUtils.clamp((progress - launchStart) / 0.34, 0, 1);
      const launchEase = 1 - Math.pow(1 - launchProgress, 3);
      const fallProgress = THREE.MathUtils.smoothstep(progress, 0.76 + ball.delay * 0.06, 0.985 + ball.delay * 0.03);
      const visibleIn = THREE.MathUtils.smoothstep(launchProgress, 0.02, 0.16);
      const visibleOut = 1 - THREE.MathUtils.smoothstep(fallProgress, 0.05, 0.95);
      const orbit = Math.sin(time * 1.8 + ball.phase) * 3.2 * (1 - fallProgress);
      const launchSwerve = Math.sin((launchProgress + ball.phase) * Math.PI * 2.2) * (1 - launchEase) * 54;

      let x = THREE.MathUtils.lerp(ball.startX, ball.targetX, launchEase) + launchSwerve + orbit;
      let y = THREE.MathUtils.lerp(ball.startY, ball.targetY, launchEase) + Math.sin(launchProgress * Math.PI) * ball.arc;

      x += fallProgress * ball.drift;
      y = THREE.MathUtils.lerp(y, -canvasSize.height / 2 - 160 - Math.abs(ball.drift) * 0.16, fallProgress);
      const pointerInfluence = getCanvasPointerInfluence(pointerRef, gl.domElement, x, y, 96);

      x += pointerInfluence.x * 18 * (1 - fallProgress);
      y += pointerInfluence.y * 14 * (1 - fallProgress);

      const pulse = 1 + Math.sin(time * 2.2 + ball.phase) * 0.035 * (1 - fallProgress);
      const scale = (ball.pixels / asset.visualSize) * visibleIn * visibleOut * pulse * (1 + pointerInfluence.strength * 0.12);

      dummy.position.set(x, y, ball.z);
      dummy.rotation.set(
        time * (1.15 + index * 0.002) + ball.phase,
        time * (1.72 + index * 0.003) + progress * Math.PI * 8 + pointerInfluence.x * 0.28,
        time * (1.34 + index * 0.0025) + ball.phase * 0.5 - pointerInfluence.y * 0.18,
      );
      dummy.scale.setScalar(Math.max(scale, 0.0001));
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[asset.geometry, asset.material, balls.length]}
      frustumCulled={false}
      renderOrder={420}
    />
  );
}

