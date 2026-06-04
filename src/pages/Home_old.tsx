import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, Suspense } from 'react';
import { AnimatePresence, motion, useScroll, useTransform, useSpring, useInView, animate, useMotionValue } from 'framer-motion';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Float, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Icon } from '@iconify/react';
import Canvas from '@/components/ThreeCanvas';
import { useDocumentTitle } from '@/lib/utils';

// --- COPY DATA ---
const COPY = {
  hero: {
    title: "CR7: THE LEGACY",
    subtitle: "Witness the evolution of a football god. An immersive, 3D-enhanced journey through the goals, the glory, and the relentless pursuit of perfection.",
    cta: "Enter the Pitch"
  },
  stats: {
    title: "By The Numbers",
    items: [
      { label: "Career Goals", value: 900, suffix: "+" },
      { label: "Ballon d'Or Awards", value: 5, suffix: "" },
      { label: "Champions Leagues", value: 5, suffix: "" },
      { label: "International Trophies", value: 2, suffix: "" }
    ]
  },
  clubs: {
    title: "The Conquests",
    subtitle: "Dominating every league he touched.",
    items: [
      { title: "Sporting CP", description: "Where the world first witnessed the raw talent of a boy from Madeira.", image: "/images/cplisboa.jpg" },
      { title: "Manchester United", description: "The transformation from a tricky winger to a global superstar and Ballon d'Or winner.", image: "/images/manchester.webp" },
      { title: "Real Madrid", description: "The peak. Shattering records, defining an era, and cementing his status as the greatest.", image: "/images/ronaldo_champions_madrid.jpg" },
      { title: "Juventus", description: "Conquering Italy and proving that age is just a number.", image: "/images/juve.jpg" },
      { title: "Al Nassr", description: "Pioneering a new era of football in the Middle East and expanding his global empire.", image: "/images/alnassr.png" }
    ]
  },
  achievements: {
    title: "Unprecedented Greatness",
    content: "Cristiano Ronaldo's career is a testament to what happens when supreme talent meets unmatched work ethic. He is the all-time leading goalscorer in the history of men's professional football, the all-time top scorer in the UEFA Champions League, and the all-time leading scorer in international football. His legacy is not just in the trophies he lifted, but in the standard of excellence he set for generations to come."
  },
  shelf: {
    title: "Ballon d'Or Shelf",
    subtitle: "Five golden years, earned one impossible standard at a time.",
    champions: "Also conquered the Champions League.",
  },
  timeline: {
    title: "From Madeira to the world",
    subtitle: "A vertical run through the badges, places, and turns that shaped the journey.",
  },
  careerMap: {
    title: "A career across the map",
    subtitle: "From island origins to European capitals and the current Saudi chapter, the route keeps crossing football's biggest stages.",
  },
  physical: {
    title: "Built for the impossible",
    subtitle: "Speed, leap, balance, and endurance shaped into one of football's most complete athletic profiles.",
  },
  matches: {
    title: "1200+ nights on the pitch",
    subtitle: "A career measured not just in goals, but in relentless appearances, minutes, pressure, and repetition.",
  },
  footer: {
    text: "CR7 Legacy Experience. A cinematic tribute to Cristiano Ronaldo. Not affiliated with Cristiano Ronaldo or his official brand."
  }
};

const EASE_EXPO = [0.16, 1, 0.3, 1] as const;
const INITIAL_PAGE_REVEAL_VARIANTS = {
  concealed: {
    opacity: 1,
    backdropFilter: 'blur(18px)',
    WebkitBackdropFilter: 'blur(18px)',
  },
  revealed: {
    opacity: 0,
    backdropFilter: 'blur(0px)',
    WebkitBackdropFilter: 'blur(0px)',
    transition: {
      duration: 1.55,
      ease: EASE_EXPO,
      delay: 0.58,
    },
  },
} as const;
const BALLON_DOR_JOURNEY_MUTED_SECTION_IDS = ['trophy-shelf'] as const;
type BallonDorJourneyMutedBounds = { top: number; bottom: number };

function getBallonDorJourneyMutedBounds(): BallonDorJourneyMutedBounds[] {
  return BALLON_DOR_JOURNEY_MUTED_SECTION_IDS.flatMap((sectionId) => {
    const section = document.getElementById(sectionId);
    if (!section) return [];

    const top = section.getBoundingClientRect().top + window.scrollY;

    return [{ top, bottom: top + section.offsetHeight }];
  });
}

function getBallonDorJourneyMuteAmount(
  scrollY: number,
  viewportHeight: number,
  bounds: BallonDorJourneyMutedBounds[],
) {
  return bounds.reduce((amount, sectionBounds) => {
    const enter = THREE.MathUtils.smoothstep(
      scrollY,
      sectionBounds.top - viewportHeight * 1.05,
      sectionBounds.top - viewportHeight * 0.28,
    );
    const leave = 1 - THREE.MathUtils.smoothstep(
      scrollY,
      sectionBounds.bottom - viewportHeight * 0.05,
      sectionBounds.bottom + viewportHeight * 0.62,
    );

    return Math.max(amount, THREE.MathUtils.clamp(Math.min(enter, leave), 0, 1));
  }, 0);
}

function lerpAngle(from: number, to: number, amount: number) {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + delta * amount;
}

type CanvasPointer = {
  clientX: number;
  clientY: number;
  active: boolean;
};
type CanvasPointerRef = React.MutableRefObject<CanvasPointer>;

function useCanvasPointer(): CanvasPointerRef {
  const pointerRef = useRef<CanvasPointer>({
    clientX: Number.NEGATIVE_INFINITY,
    clientY: Number.NEGATIVE_INFINITY,
    active: false,
  });

  useEffect(() => {
    const syncPointer = (event: PointerEvent) => {
      pointerRef.current.clientX = event.clientX;
      pointerRef.current.clientY = event.clientY;
      pointerRef.current.active = true;
    };
    const clearPointer = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener('pointermove', syncPointer, { passive: true });
    window.addEventListener('pointerleave', clearPointer);
    window.addEventListener('blur', clearPointer);

    return () => {
      window.removeEventListener('pointermove', syncPointer);
      window.removeEventListener('pointerleave', clearPointer);
      window.removeEventListener('blur', clearPointer);
    };
  }, []);

  return pointerRef;
}

function getCanvasPointerInfluence(
  pointerRef: CanvasPointerRef,
  canvas: HTMLCanvasElement,
  objectX: number,
  objectY: number,
  radius: number,
) {
  const pointer = pointerRef.current;
  if (!pointer.active) return { x: 0, y: 0, strength: 0 };

  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0, strength: 0 };

  const pointerX = pointer.clientX - rect.left - rect.width / 2;
  const pointerY = rect.height / 2 - (pointer.clientY - rect.top);
  const dx = objectX - pointerX;
  const dy = objectY - pointerY;
  const distance = Math.hypot(dx, dy);
  const strength = 1 - THREE.MathUtils.smoothstep(distance, radius * 0.34, radius);

  if (strength <= 0.001) return { x: 0, y: 0, strength: 0 };

  const safeDistance = Math.max(distance, 0.001);

  return {
    x: (dx / safeDistance) * strength,
    y: (dy / safeDistance) * strength,
    strength,
  };
}

const BALLON_DOR_SHELF_ITEMS = [
  { index: 0, revealAt: 0.08, phase: 0 },
  { index: 1, revealAt: 0.24, phase: 0.8 },
  { index: 2, revealAt: 0.4, phase: 1.6 },
  { index: 3, revealAt: 0.56, phase: 2.4 },
  { index: 4, revealAt: 0.72, phase: 3.2 },
] as const;
const BALLON_DOR_SHELF_REVEAL_DURATION = 0.22;
const CHAMPIONS_LEAGUE_SHELF_ITEMS = [
  { index: 0, passAt: 0.14, phase: 0.15, lane: -0.06 },
  { index: 1, passAt: 0.26, phase: 0.9, lane: 0.06 },
  { index: 2, passAt: 0.38, phase: 1.65, lane: -0.02 },
  { index: 3, passAt: 0.5, phase: 2.4, lane: 0.08 },
  { index: 4, passAt: 0.62, phase: 3.15, lane: -0.08 },
] as const;
const CHAMPIONS_LEAGUE_SHELF_PASS_DURATION = 0.4;
const CAREER_TIMELINE_ITEMS = [
  {
    year: '1985',
    title: 'Madeira',
    label: 'Born in Funchal',
    description: 'The story begins far from the biggest stadiums, with the hunger that never really left.',
    image: '/images/ball.png',
    imageClassName: 'p-1',
  },
  {
    year: '1997',
    title: 'Sporting CP',
    label: 'The academy leap',
    description: 'A teenage move to Lisbon turns raw speed and nerve into a professional future.',
    image: '/images/teams/Sporting_CP_crest.svg.png',
  },
  {
    year: '2003',
    title: 'Manchester United',
    label: 'The global breakout',
    description: 'Old Trafford sharpens the winger into a superstar built for the biggest nights.',
    image: '/images/teams/Manchester_United_FC_crest.svg',
  },
  {
    year: '2009',
    title: 'Real Madrid',
    label: 'The record machine',
    description: 'Goals, Champions Leagues, and a peak that rewrote what dominance looked like.',
    image: '/images/teams/Real_Madrid_CF.svg',
  },
  {
    year: '2018',
    title: 'Juventus',
    label: 'The Italian challenge',
    description: 'A new league, a new rhythm, and the same impossible standard.',
    image: '/images/teams/juventus.webp',
  },
  {
    year: '2023',
    title: 'Al Nassr',
    label: 'The current chapter',
    description: 'The journey expands again, carrying the spectacle into a new football frontier.',
    image: '/images/teams/Al-Nassr_FC.png',
  },
] as const;
const CAREER_MAP_STOPS = [
  {
    year: '1985',
    city: 'Funchal',
    country: 'Madeira',
    title: 'The origin point',
    note: 'The island start that makes the whole route feel impossible.',
    image: '/images/ball.png',
    x: 366,
    y: 279,
  },
  {
    year: '1997',
    city: 'Lisbon',
    country: 'Portugal',
    title: 'Sporting CP',
    note: 'The academy jump, the first professional platform.',
    image: '/images/teams/Sporting_CP_crest.svg.png',
    x: 425,
    y: 234,
  },
  {
    year: '2003',
    city: 'Manchester',
    country: 'England',
    title: 'Manchester United',
    note: 'The global breakout begins under the Premier League lights.',
    image: '/images/teams/Manchester_United_FC_crest.svg',
    x: 446,
    y: 178,
  },
  {
    year: '2009',
    city: 'Madrid',
    country: 'Spain',
    title: 'Real Madrid',
    note: 'The record machine settles into its most ruthless form.',
    image: '/images/teams/Real_Madrid_CF.svg',
    x: 465,
    y: 252,
  },
  {
    year: '2018',
    city: 'Turin',
    country: 'Italy',
    title: 'Juventus',
    note: 'A new league, a new challenge, the same standard.',
    image: '/images/teams/juventus.webp',
    x: 516,
    y: 221,
  },
  {
    year: '2023',
    city: 'Riyadh',
    country: 'Saudi Arabia',
    title: 'Al Nassr',
    note: 'The current chapter pulls the spotlight east.',
    image: '/images/teams/Al-Nassr_FC.png',
    x: 662,
    y: 306,
  },
] as const;
const CAREER_MAP_ROUTE_PATH =
  'M366 279 L425 234 L446 178 L465 252 L516 221 L662 306';
const CAREER_MAP_ROUTE_SEGMENTS = CAREER_MAP_STOPS.slice(1).map((stop, index) => {
  const start = CAREER_MAP_STOPS[index];
  return {
    start,
    end: stop,
    length: Math.hypot(stop.x - start.x, stop.y - start.y),
  };
});
const CAREER_MAP_ROUTE_LENGTH = CAREER_MAP_ROUTE_SEGMENTS.reduce((total, segment) => total + segment.length, 0);
const CAREER_MAP_STOP_PROGRESS = CAREER_MAP_STOPS.map((_, index) => {
  if (index === 0) return 0;

  const distance = CAREER_MAP_ROUTE_SEGMENTS
    .slice(0, index)
    .reduce((total, segment) => total + segment.length, 0);

  return distance / Math.max(1, CAREER_MAP_ROUTE_LENGTH);
});
const CAREER_MAP_SCROLL_START_HOLD = 0;
const CAREER_MAP_SCROLL_END_HOLD = 0;
const getCareerMapRouteProgressFromScroll = (scrollProgress: number) => {
  const travelRange = 1 - CAREER_MAP_SCROLL_START_HOLD - CAREER_MAP_SCROLL_END_HOLD;
  return gsap.utils.clamp(0, 1, (scrollProgress - CAREER_MAP_SCROLL_START_HOLD) / travelRange);
};
const getCareerMapScrollProgressFromRoute = (routeProgress: number) => {
  const travelRange = 1 - CAREER_MAP_SCROLL_START_HOLD - CAREER_MAP_SCROLL_END_HOLD;
  return CAREER_MAP_SCROLL_START_HOLD + gsap.utils.clamp(0, 1, routeProgress) * travelRange;
};
const getCareerMapRoutePoint = (rawProgress: number) => {
  const progress = gsap.utils.clamp(0, 1, rawProgress);
  let remainingDistance = CAREER_MAP_ROUTE_LENGTH * progress;

  for (const segment of CAREER_MAP_ROUTE_SEGMENTS) {
    if (remainingDistance <= segment.length) {
      const segmentProgress = segment.length === 0 ? 0 : remainingDistance / segment.length;

      return {
        x: segment.start.x + (segment.end.x - segment.start.x) * segmentProgress,
        y: segment.start.y + (segment.end.y - segment.start.y) * segmentProgress,
      };
    }

    remainingDistance -= segment.length;
  }

  return CAREER_MAP_STOPS[CAREER_MAP_STOPS.length - 1];
};
const getCareerMapProgressStartOffset = (stage: HTMLElement) => {
  return Math.max(0, stage.offsetTop - window.innerHeight * 0.16);
};
const PHYSICAL_STATS = [
  {
    label: 'Top Speed',
    value: '34',
    unit: 'km/h',
    description: 'Explosive open-field pace for counterattacks and diagonal runs.',
  },
  {
    label: 'Vertical Leap',
    value: '78',
    unit: 'cm',
    description: 'Hang time and timing that turn crosses into signature headers.',
  },
  {
    label: 'Aerial Reach',
    value: '2.56',
    unit: 'm',
    description: 'A towering jump profile that makes the box feel smaller.',
  },
  {
    label: 'Shot Power',
    value: '120+',
    unit: 'km/h',
    description: 'Long-range striking force built from core, hips, and technique.',
  },
  {
    label: 'Acceleration',
    value: 'Elite',
    unit: '',
    description: 'First-step burst to separate from markers in tight spaces.',
  },
  {
    label: 'Endurance',
    value: '90',
    unit: 'min',
    description: 'A full-match engine tuned for repeated sprints and late chances.',
  },
] as const;
const PHYSICAL_REVEAL_IMAGE = '/images/ronaldo_jump.jpeg';
const PHYSICAL_REVEAL_FALLBACK_IMAGE = '/images/ronaldo_champions_madrid.jpg';
const MATCH_MILESTONES = [
  { value: '1200+', label: 'Senior appearances', detail: 'Club and country, season after season.' },
  { value: '90K+', label: 'Minutes of pressure', detail: 'A full career lived under floodlights.' },
  { value: '5', label: 'Top leagues & stages', detail: 'Portugal, England, Spain, Italy, Saudi Arabia, and Europe.' },
  { value: '22+', label: 'Professional seasons', detail: 'Longevity built on discipline and reinvention.' },
] as const;
const MATCH_LEDGER_ROWS = Array.from({ length: 12 }, (_, index) => ({
  label: `${(index + 1) * 100}`,
  delay: index * 0.045,
}));
const INITIAL_LOADING_ASSETS = [
  '/images/stadium.jpg',
  '/images/cp_sporting.jpg',
  '/images/manchester.webp',
  '/images/ronaldo_champions_madrid.jpg',
  PHYSICAL_REVEAL_IMAGE,
  '/images/juve.jpg',
  '/images/nassr.webp',
  '/images/ball.png',
  '/images/teams/Sporting_CP_crest.svg.png',
  '/images/teams/Manchester_United_FC_crest.svg',
  '/images/teams/Real_Madrid_CF.svg',
  '/images/teams/juventus.webp',
  '/images/teams/Al-Nassr_FC.png',
  '/models/ballon_dor.glb',
  '/models/trophy_cup.glb',
  '/models/jabulani.glb',
] as const;

type CenteredModel = { object: THREE.Group; visualSize: number; materials: THREE.Material[] };
type SeparatedBallonDorModel = {
  ball: THREE.Group;
  base: THREE.Group;
  visualSize: number;
  materials: THREE.Material[];
};

gsap.registerPlugin(ScrollTrigger);

// --- 3D SCENE COMPONENTS ---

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

function preloadInitialAsset(src: string) {
  if (/\.(png|jpe?g|webp|gif)$/i.test(src)) {
    return new Promise<void>((resolve) => {
      const image = new Image();
      image.onload = () => resolve();
      image.onerror = () => resolve();
      image.src = src;
    });
  }

  return new Promise<void>((resolve) => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 6000);

    fetch(src, { cache: 'force-cache', signal: controller.signal })
      .catch(() => undefined)
      .finally(() => {
        window.clearTimeout(timeoutId);
        resolve();
      });
  });
}

function waitForWindowLoad() {
  if (document.readyState === 'complete') return Promise.resolve();

  return new Promise<void>((resolve) => {
    window.addEventListener('load', () => resolve(), { once: true });
  });
}

function cloneCenteredModel(
  scene: THREE.Group,
  options: {
    disableDepth?: boolean;
    transparent?: boolean;
    renderOrder?: number;
    preferEmissiveMapAsDiffuse?: boolean;
    doubleSide?: boolean;
  } = {},
): CenteredModel {
  const cloned = scene.clone(true);
  const bounds = new THREE.Box3().setFromObject(cloned);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const visualSize = Math.max(size.x, size.y, size.z) || 1;
  const materials: THREE.Material[] = [];

  cloned.position.sub(center);
  cloned.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;

    mesh.renderOrder = options.renderOrder ?? 0;
    mesh.frustumCulled = false;

    const sourceMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const clonedMaterials = sourceMaterials.map((material) => {
      const clonedMaterial = material.clone();
      const texturedMaterial = clonedMaterial as THREE.MeshStandardMaterial & {
        emissiveMap?: THREE.Texture | null;
        emissive?: THREE.Color;
      };

      if (options.preferEmissiveMapAsDiffuse && texturedMaterial.emissiveMap && !texturedMaterial.map) {
        texturedMaterial.map = texturedMaterial.emissiveMap;
        texturedMaterial.map.colorSpace = THREE.SRGBColorSpace;
        texturedMaterial.map.flipY = false;
        texturedMaterial.map.needsUpdate = true;
        texturedMaterial.color.set(0xffffff);
        texturedMaterial.emissive?.set(0x000000);
        texturedMaterial.metalness = 0.02;
        texturedMaterial.roughness = 0.82;
      }

      if (options.disableDepth) {
        clonedMaterial.depthTest = false;
        clonedMaterial.depthWrite = false;
      }

      if (options.doubleSide) {
        clonedMaterial.side = THREE.DoubleSide;
      }

      if (options.transparent) {
        clonedMaterial.transparent = true;
        clonedMaterial.opacity = 0;
      }

      clonedMaterial.needsUpdate = true;
      materials.push(clonedMaterial);
      return clonedMaterial;
    });

    mesh.material = Array.isArray(mesh.material) ? clonedMaterials : clonedMaterials[0];
  });

  return { object: cloned, visualSize, materials };
}

function createSeparatedBallonDorModel(
  scene: THREE.Group,
  options: {
    disableDepth?: boolean;
    transparent?: boolean;
    renderOrder?: number;
    doubleSide?: boolean;
  } = {},
): SeparatedBallonDorModel {
  const cloned = scene.clone(true);
  cloned.updateWorldMatrix(true, true);

  const bounds = new THREE.Box3().setFromObject(cloned);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const visualSize = Math.max(size.x, size.y, size.z) || 1;
  const ball = new THREE.Group();
  const base = new THREE.Group();
  const materials: THREE.Material[] = [];

  cloned.traverse((node) => {
    const sourceMesh = node as THREE.Mesh;
    if (!sourceMesh.isMesh) return;

    sourceMesh.updateWorldMatrix(true, false);

    const geometry = sourceMesh.geometry.clone();
    geometry.applyMatrix4(sourceMesh.matrixWorld);
    geometry.translate(-center.x, -center.y, -center.z);
    geometry.computeBoundingBox();

    const sourceMaterials = Array.isArray(sourceMesh.material) ? sourceMesh.material : [sourceMesh.material];
    const clonedMaterials = sourceMaterials.map((material) => {
      const clonedMaterial = material.clone();

      clonedMaterial.depthTest = options.disableDepth ? false : true;
      clonedMaterial.depthWrite = options.disableDepth ? false : true;

      if (options.doubleSide) {
        clonedMaterial.side = THREE.DoubleSide;
      }

      if (options.transparent) {
        clonedMaterial.transparent = true;
        clonedMaterial.opacity = 0;
      }

      clonedMaterial.needsUpdate = true;
      materials.push(clonedMaterial);
      return clonedMaterial;
    });

    const materialNames = sourceMaterials.map((material) => material.name.toLowerCase()).join(' ');
    const targetGroup = materialNames.includes('silver') ? base : ball;
    const mesh = new THREE.Mesh(geometry, Array.isArray(sourceMesh.material) ? clonedMaterials : clonedMaterials[0]);

    mesh.renderOrder = options.renderOrder ?? 0;
    mesh.frustumCulled = false;
    targetGroup.add(mesh);
  });

  return { ball, base, visualSize, materials };
}

function GlobalJabulaniOverlay() {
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

function GlobalBallonDorJourneyOverlay() {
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
        <div className="font-mono text-[10px] uppercase tracking-[0.32em] text-[#D4AF37] sm:text-xs">
          Final Form
        </div>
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
    const assemble = THREE.MathUtils.smoothstep(finalRawProgress, 0.08, 0.68);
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

function BallonDorAssemblySection() {
  return (
    <section
      id="ballon-assembly"
      className="relative z-10 h-[385vh] min-h-[2900px] overflow-visible bg-[rgb(var(--color-primary))] text-white"
    >
      <div className="sticky top-0 h-screen min-h-[640px] overflow-hidden">
        <img
          src="/images/stadium.jpg"
          alt=""
          loading="lazy"
          draggable={false}
          className="absolute inset-0 h-full w-full select-none object-cover opacity-48"
        />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(212,175,55,0.18),transparent_28%),linear-gradient(180deg,rgba(0,0,0,0.18),rgba(0,0,0,0.58)_72%,rgba(0,0,0,0.82))]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.72)_100%)]" />
      </div>
    </section>
  );
}

function getShelfSlotX(index: number, width: number): number {
  const usableWidth = width < 640 ? width * 0.74 : width * 0.72;
  const slotGap = usableWidth / 4;
  return -usableWidth / 2 + slotGap * index;
}

function BallonDorShelfSection() {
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

function GoalStormSection() {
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

function PhysicalStatsSection() {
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

function MatchesSection() {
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

function Scene() {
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

// --- UI COMPONENTS ---

function CareerTimelineSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);
  const jabulaniRef = useRef<HTMLImageElement | null>(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const fill = fillRef.current;
    const jabulani = jabulaniRef.current;
    if (!section || !track || !fill || !jabulani) return;

    const ctx = gsap.context(() => {
      gsap.set(fill, {
        scaleY: 0,
        transformOrigin: 'top center',
      });
      gsap.set(jabulani, {
        y: 0,
        rotate: -18,
        scale: 0.9,
      });

      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 72%',
          end: 'bottom 48%',
          scrub: 0.7,
          invalidateOnRefresh: true,
        },
      });

      timeline
        .to(fill, {
          scaleY: 1,
          duration: 1,
          ease: 'none',
        }, 0)
        .to(jabulani, {
          y: () => Math.max(0, track.offsetHeight - jabulani.offsetHeight),
          rotate: 880,
          scale: 1.08,
          duration: 1,
          ease: 'none',
        }, 0);
    }, section);

    ScrollTrigger.refresh();

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="timeline"
      ref={sectionRef}
      className="relative z-10 overflow-hidden bg-[#101216] px-4 py-20 text-[rgb(var(--color-primary-fg))] sm:px-6 sm:py-24 md:px-12 md:py-28 lg:px-24"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(212,175,55,0.16),transparent_28%),radial-gradient(circle_at_86%_46%,rgba(255,255,255,0.08),transparent_30%),linear-gradient(180deg,rgba(255,255,255,0.04),transparent_34%)]" />
      <div className="relative mx-auto max-w-7xl">
        <div className="mb-14 max-w-3xl sm:mb-16 md:mb-20">
          <div className="mb-4 font-mono text-[10px] uppercase tracking-[0.24em] text-[#D4AF37] sm:mb-5 sm:text-xs sm:tracking-[0.32em]">Career Timeline</div>
          <h2 className="font-display text-[2.55rem] font-bold uppercase leading-[0.92] tracking-tight sm:text-6xl lg:text-7xl">
            {COPY.timeline.title}
          </h2>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/64 sm:mt-6 sm:text-lg">
            {COPY.timeline.subtitle}
          </p>
        </div>

        <div className="relative">
          <div
            ref={trackRef}
            className="absolute bottom-8 top-6 left-5 w-px overflow-visible bg-white/12 sm:left-7 md:bottom-10 md:top-8 md:left-1/2 md:-translate-x-1/2"
            aria-hidden="true"
          >
            <div ref={fillRef} className="h-full w-full origin-top bg-[#D4AF37]" />
            <img
              ref={jabulaniRef}
              src="/images/ball.png"
              alt=""
              draggable={false}
              className="absolute -left-[18px] top-0 h-9 w-9 select-none rounded-full border border-white/20 bg-black/30 p-1 shadow-[0_0_32px_rgba(212,175,55,0.38)] will-change-transform sm:-left-[22px] sm:h-11 sm:w-11 md:-left-[27px] md:h-14 md:w-14"
              style={{ maxWidth: 'none' }}
            />
          </div>

          <div className="space-y-9 sm:space-y-12 md:space-y-16">
            {CAREER_TIMELINE_ITEMS.map((item, index) => {
              const alignRight = index % 2 === 1;

              return (
                <motion.article
                  key={`${item.year}-${item.title}`}
                  initial={{ opacity: 0, y: 48, filter: 'blur(10px)' }}
                  whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  viewport={{ once: true, amount: 0.42 }}
                  transition={{ duration: 0.82, ease: EASE_EXPO }}
                  className="relative grid min-h-[168px] grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-4 sm:min-h-[178px] sm:grid-cols-[3.35rem_minmax(0,1fr)] sm:gap-5 md:min-h-[190px] md:grid-cols-2 md:gap-16"
                >
                  <div
                    className={`relative z-10 col-start-2 ${alignRight ? 'md:col-start-2' : 'md:col-start-1 md:row-start-1'}`}
                  >
                    <div className="border border-white/10 bg-white/[0.045] p-4 shadow-2xl shadow-black/20 backdrop-blur-md sm:p-6 md:p-7">
                      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/90 p-2.5 shadow-[0_18px_45px_rgba(0,0,0,0.28)] sm:h-20 sm:w-20 sm:p-3">
                          <img
                            src={item.image}
                            alt={`${item.title} crest`}
                            loading="lazy"
                            className={`h-full w-full object-contain ${item.imageClassName ?? ''}`}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] sm:text-xs sm:tracking-[0.28em]">{item.year}</div>
                          <h3 className="mt-2 break-words font-display text-2xl font-bold uppercase tracking-tight text-white sm:text-4xl">
                            {item.title}
                          </h3>
                          <p className="mt-2 break-words font-mono text-[10px] uppercase tracking-[0.16em] text-white/48 sm:text-[11px] sm:tracking-[0.2em]">
                            {item.label}
                          </p>
                          <p className="mt-4 text-sm leading-relaxed text-white/68 sm:text-base">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="absolute left-5 top-1/2 z-20 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#D4AF37] bg-[#101216] shadow-[0_0_22px_rgba(212,175,55,0.4)] sm:left-7 sm:h-4 sm:w-4 md:left-1/2" />
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function CareerWorldMapSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const routePathRef = useRef<SVGPathElement | null>(null);
  const markerRef = useRef<SVGGElement | null>(null);
  const markerBallRef = useRef<SVGGElement | null>(null);
  const activeIndexRef = useRef(0);
  const stopProgressesRef = useRef<number[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeStop = CAREER_MAP_STOPS[activeIndex];

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const routePath = routePathRef.current;
    const marker = markerRef.current;
    const markerBall = markerBallRef.current;
    if (!section || !stage || !routePath || !marker || !markerBall) return;

    let progressTween: gsap.core.Tween | null = null;
    let scrollTrigger: ScrollTrigger | null = null;
    let cleanupMapListeners: (() => void) | null = null;

    const ctx = gsap.context(() => {
      stage.dataset.careerMapStartOffset = String(stage.offsetTop);
      stopProgressesRef.current = [...CAREER_MAP_STOP_PROGRESS];
      routePath.style.strokeDasharray = `${CAREER_MAP_ROUTE_LENGTH}`;

      const getProgressStartOffset = () => getCareerMapProgressStartOffset(stage);
      stage.dataset.careerMapProgressStartOffset = String(getProgressStartOffset());

      const setMapProgress = (rawProgress: number) => {
        const progress = gsap.utils.clamp(0, 1, rawProgress);
        const routePoint = getCareerMapRoutePoint(progress);
        const segmentProgress = (progress * (CAREER_MAP_STOPS.length - 1)) % 1;
        const hopY = -Math.sin(segmentProgress * Math.PI) * 18;
        const pulse = 1 + Math.sin(progress * Math.PI * (CAREER_MAP_STOPS.length - 1)) * 0.08;
        const rotation = progress * 1080;

        routePath.style.strokeDashoffset = `${CAREER_MAP_ROUTE_LENGTH * (1 - progress)}`;
        marker.setAttribute('transform', `translate(${routePoint.x} ${routePoint.y}) scale(${0.96 + progress * 0.1})`);
        markerBall.setAttribute('transform', `translate(0 ${hopY}) rotate(${rotation}) scale(${pulse})`);

        const nextIndex = CAREER_MAP_STOP_PROGRESS.reduce((closestIndex, stopProgress, index) => {
          return Math.abs(stopProgress - progress) < Math.abs(CAREER_MAP_STOP_PROGRESS[closestIndex] - progress)
            ? index
            : closestIndex;
        }, 0);

        if (nextIndex !== activeIndexRef.current) {
          activeIndexRef.current = nextIndex;
          setActiveIndex(nextIndex);
        }
      };

      const progressState = { value: 0 };
      const getCurrentScrollProgress = () => {
        const sectionTop = section.getBoundingClientRect().top + window.scrollY;
        const scrollStart = sectionTop + getProgressStartOffset();
        const scrollEnd = sectionTop + section.offsetHeight - window.innerHeight;
        const scrollRange = Math.max(1, scrollEnd - scrollStart);

        return gsap.utils.clamp(0, 1, (window.scrollY - scrollStart) / scrollRange);
      };
      const smoothMapProgress = (progress: number, immediate = false) => {
        progressTween?.kill();

        if (immediate) {
          progressState.value = progress;
          setMapProgress(progress);
          return;
        }

        progressTween = gsap.to(progressState, {
          value: progress,
          duration: 0.08,
          ease: 'power1.out',
          overwrite: true,
          onUpdate() {
            setMapProgress(progressState.value);
          },
        });
      };
      const syncMapProgress = (immediate = false) => {
        smoothMapProgress(getCareerMapRouteProgressFromScroll(getCurrentScrollProgress()), immediate);
      };

      syncMapProgress(true);

      scrollTrigger = ScrollTrigger.create({
        trigger: section,
        start: () => `top+=${getProgressStartOffset()} top`,
        end: 'bottom bottom',
        invalidateOnRefresh: true,
        onUpdate: (self) => smoothMapProgress(getCareerMapRouteProgressFromScroll(self.progress)),
        onRefresh: () => {
          stage.dataset.careerMapProgressStartOffset = String(getProgressStartOffset());
          syncMapProgress(true);
        },
      });

      const handleWindowResize = () => {
        stage.dataset.careerMapStartOffset = String(stage.offsetTop);
        stage.dataset.careerMapProgressStartOffset = String(getProgressStartOffset());
        syncMapProgress(true);
      };

      window.addEventListener('resize', handleWindowResize);
      cleanupMapListeners = () => {
        window.removeEventListener('resize', handleWindowResize);
      };

      requestAnimationFrame(() => syncMapProgress(true));
    }, section);

    ScrollTrigger.refresh();

    return () => {
      cleanupMapListeners?.();
      progressTween?.kill();
      scrollTrigger?.kill();
      ctx.revert();
    };
  }, []);

  const scrollToStop = (index: number) => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;

    const routeProgress = stopProgressesRef.current[index] ?? index / Math.max(1, CAREER_MAP_STOPS.length - 1);
    const scrollProgress = getCareerMapScrollProgressFromRoute(routeProgress);
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    const progressStartOffset = Number(stage.dataset.careerMapProgressStartOffset) || 0;
    const scrollStart = sectionTop + progressStartOffset;
    const scrollEnd = sectionTop + section.offsetHeight - window.innerHeight;
    const scrollRange = Math.max(1, scrollEnd - scrollStart);

    setActiveIndex(index);
    activeIndexRef.current = index;
    window.scrollTo({
      top: scrollStart + scrollRange * scrollProgress,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id="career-map"
      ref={sectionRef}
      className="relative z-10 h-[355vh] min-h-[2600px] overflow-visible bg-[#07100f] text-white"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_24%_18%,rgba(212,175,55,0.18),transparent_30%),radial-gradient(circle_at_78%_62%,rgba(35,120,110,0.16),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.05),transparent_32%,rgba(0,0,0,0.36))]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.16] [background-image:linear-gradient(rgba(255,255,255,0.16)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.16)_1px,transparent_1px)] [background-size:64px_64px]" />

      <div className="relative mx-auto max-w-7xl px-6 pb-6 pt-28 md:px-12 lg:px-24 lg:pt-32">
        <div className="max-w-3xl">
          <div className="mb-5 font-mono text-xs uppercase tracking-[0.32em] text-[#D4AF37]">World Career Map</div>
          <h2 className="font-display text-4xl font-bold uppercase leading-[0.92] tracking-tight sm:text-6xl lg:text-7xl">
            {COPY.careerMap.title}
          </h2>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/64 sm:text-lg">
            {COPY.careerMap.subtitle}
          </p>
        </div>
      </div>

      <div
        ref={stageRef}
        className="relative mt-10 flex min-h-[calc(100vh-4rem)] items-center overflow-hidden px-6 pb-20 pt-6 sm:mt-14 md:px-12 lg:sticky lg:top-16 lg:mt-[10vh] lg:px-24 lg:pb-16"
      >
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.34fr)]">
          <div>
            <div className="relative overflow-hidden rounded-sm border border-white/10 bg-[#0d1715]/82 shadow-2xl shadow-black/35 backdrop-blur-xl">
              <div className="absolute left-5 top-5 z-20 rounded-full border border-[#D4AF37]/35 bg-black/30 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-[#D4AF37] backdrop-blur-md">
                Route {String(activeIndex + 1).padStart(2, '0')} / {String(CAREER_MAP_STOPS.length).padStart(2, '0')}
              </div>

              <svg
                viewBox="0 0 1000 520"
                role="img"
                aria-label="Cristiano Ronaldo career route world map"
                className="block h-[clamp(330px,52vw,680px)] w-full lg:h-[clamp(430px,48vw,720px)]"
              >
                <defs>
                  <radialGradient id="career-map-ocean" cx="50%" cy="48%" r="68%">
                    <stop offset="0%" stopColor="#17322f" />
                    <stop offset="54%" stopColor="#0d1d1b" />
                    <stop offset="100%" stopColor="#050808" />
                  </radialGradient>
                  <filter id="career-map-glow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="7" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <rect width="1000" height="520" fill="url(#career-map-ocean)" />
                <g opacity="0.24" stroke="#ffffff" strokeWidth="0.6">
                  {Array.from({ length: 9 }, (_, index) => (
                    <line key={`lat-${index}`} x1="0" x2="1000" y1={64 + index * 48} y2={64 + index * 48} />
                  ))}
                  {Array.from({ length: 13 }, (_, index) => (
                    <line key={`lon-${index}`} x1={58 + index * 74} x2={58 + index * 74} y1="0" y2="520" />
                  ))}
                </g>

                <g fill="#d7d1b8" opacity="0.2">
                  <path d="M108 160 C150 84 260 74 318 132 C366 179 330 242 268 252 C210 262 124 236 108 160Z" />
                  <path d="M214 276 C260 266 306 312 294 378 C282 440 230 486 190 454 C150 424 170 308 214 276Z" />
                  <path d="M428 122 C472 78 556 84 612 126 C660 162 674 214 626 244 C574 276 528 232 484 254 C440 276 392 230 400 178 C404 154 412 136 428 122Z" />
                  <path d="M522 262 C568 250 612 290 600 342 C588 394 540 438 498 420 C456 402 468 286 522 262Z" />
                  <path d="M620 166 C690 102 804 132 858 196 C906 254 864 332 774 314 C728 304 704 260 660 272 C606 286 574 208 620 166Z" />
                  <path d="M782 352 C834 334 910 366 928 414 C892 458 810 454 770 410 C746 384 750 364 782 352Z" />
                </g>

                <path
                  d={CAREER_MAP_ROUTE_PATH}
                  fill="none"
                  stroke="rgba(212,175,55,0.18)"
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#career-map-glow)"
                />
                <path
                  data-career-map-route
                  ref={routePathRef}
                  d={CAREER_MAP_ROUTE_PATH}
                  fill="none"
                  stroke="#D4AF37"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#career-map-glow)"
                />

                {CAREER_MAP_STOPS.map((stop, index) => {
                  const isActive = index === activeIndex;
                  const isVisited = index <= activeIndex;

                  return (
                    <g key={stop.city} transform={`translate(${stop.x} ${stop.y})`}>
                      <circle
                        r={isActive ? 18 : 13}
                        fill={isVisited ? 'rgba(212,175,55,0.2)' : 'rgba(255,255,255,0.08)'}
                        stroke={isVisited ? '#D4AF37' : 'rgba(255,255,255,0.22)'}
                        strokeWidth="2"
                      />
                      <circle r={isActive ? 6 : 4} fill={isVisited ? '#D4AF37' : 'rgba(255,255,255,0.38)'} />
                      <text
                        x="0"
                        y="-24"
                        textAnchor="middle"
                        className="fill-white font-mono text-[18px] uppercase tracking-[0.14em]"
                        opacity={isActive ? 1 : 0.48}
                      >
                        {stop.city}
                      </text>
                    </g>
                  );
                })}

                <g ref={markerRef} data-career-map-marker>
                  <g ref={markerBallRef} data-career-map-ball>
                    <circle r="23" fill="rgba(0,0,0,0.34)" />
                    <image href="/images/ball.png" x="-19" y="-19" width="38" height="38" />
                  </g>
                </g>
              </svg>
            </div>
          </div>

          <aside className="relative">
            <motion.div
              key={activeStop.city}
              initial={{ opacity: 0, y: 18, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.45, ease: EASE_EXPO }}
              className="border border-white/10 bg-white/[0.055] p-6 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-7"
            >
              <div className="flex items-start gap-5">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/92 p-3 shadow-[0_18px_45px_rgba(0,0,0,0.28)]">
                  <img src={activeStop.image} alt="" className="h-full w-full object-contain" loading="lazy" />
                </div>
                <div>
                  <div className="font-mono text-xs uppercase tracking-[0.28em] text-[#D4AF37]">{activeStop.year}</div>
                  <h3 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-white">
                    {activeStop.city}
                  </h3>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-white/48">
                    {activeStop.country}
                  </p>
                </div>
              </div>
              <div className="mt-7 border-l border-[#D4AF37]/45 pl-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">{activeStop.title}</p>
                <p className="mt-3 text-sm leading-relaxed text-white/68 sm:text-base">{activeStop.note}</p>
              </div>
            </motion.div>

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
              {CAREER_MAP_STOPS.map((stop, index) => (
                <button
                  key={`map-stop-${stop.city}`}
                  type="button"
                  onClick={() => scrollToStop(index)}
                  className={`rounded-sm border px-3 py-2 text-left font-mono text-[10px] uppercase tracking-[0.18em] transition-colors ${
                    index === activeIndex
                      ? 'border-[#D4AF37]/70 bg-[#D4AF37]/14 text-[#D4AF37]'
                      : 'border-white/10 bg-white/[0.035] text-white/42 hover:border-white/25 hover:text-white/70'
                  }`}
                >
                  {stop.city}
                </button>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

function InitialLoadingScreen({ visible }: { visible: boolean }) {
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

function InitialPageReveal({ enabled }: { enabled: boolean }) {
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

function AnimatedNumber({ value, suffix }: { value: number, suffix: string }) {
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

function ScrollWritingText({
  text,
  className,
  element = 'p',
}: {
  text: string;
  className: string;
  element?: 'h2' | 'p';
}) {
  const words = useMemo(() => text.split(' '), [text]);
  const Element = element;

  return (
    <Element aria-label={text} className={className}>
      {words.map((word, wordIndex) => (
        <React.Fragment key={`${word}-${wordIndex}`}>
          <span aria-hidden="true" className="inline-block whitespace-nowrap">
            {[...word].map((char, charIndex) => (
              <span
                key={`${char}-${wordIndex}-${charIndex}`}
                data-writing-char
                className="inline-block will-change-transform"
              >
                {char}
              </span>
            ))}
          </span>
          {wordIndex < words.length - 1 && <span aria-hidden="true"> </span>}
        </React.Fragment>
      ))}
    </Element>
  );
}

function AchievementsWritingSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const content = contentRef.current;
    if (!section || !content) return;

    const ctx = gsap.context(() => {
      const chars = gsap.utils.toArray<HTMLElement>('[data-writing-char]', content);
      if (!chars.length) return;

      const timeline = gsap.timeline({ paused: true });

      gsap.set(chars, {
        autoAlpha: 0,
        y: 18,
        color: '#D4AF37',
        textShadow: '0 0 18px rgba(212,175,55,0.34)',
      });

      timeline
        .to(chars, {
          autoAlpha: 1,
          y: 0,
          color: '#D4AF37',
          duration: 0.5,
          ease: 'power2.out',
          stagger: { each: 0.022, from: 'start' },
        }, 0)
        .to(chars, {
          color: '#ffffff',
          textShadow: '0 0 0 rgba(255,255,255,0)',
          duration: 0.92,
          ease: 'power1.inOut',
          stagger: { each: 0.022, from: 'start' },
        }, 0.18);

      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.15,
        animation: timeline,
        invalidateOnRefresh: true,
      });
    }, section);

    ScrollTrigger.refresh();

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} id="achievements" className="relative z-10 min-h-[320vh] bg-[#101216] text-white sm:min-h-[300vh]">
      <div className="sticky top-0 flex min-h-screen items-center overflow-hidden px-6 py-24 md:px-12 lg:px-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_22%,rgba(212,175,55,0.16),transparent_30%),radial-gradient(circle_at_82%_68%,rgba(239,35,60,0.13),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.045),transparent_34%,rgba(0,0,0,0.36))]" />
        <div ref={contentRef} className="relative mx-auto max-w-4xl text-center" data-achievements-writing>
          <motion.div
            initial={{ opacity: 0, scale: 0 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: EASE_EXPO }}
            className="mx-auto mb-10 flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/[0.035] md:mb-12"
          >
            <Icon icon="mdi:crown" className="h-6 w-6 text-[#D4AF37]" />
          </motion.div>

          <ScrollWritingText
            element="h2"
            text={COPY.achievements.title}
            className="mb-10 font-display text-3xl font-bold uppercase tracking-tight md:mb-12 md:text-5xl"
          />

          <ScrollWritingText
            text={COPY.achievements.content}
            className="font-body text-xl leading-relaxed md:text-3xl"
          />
        </div>
      </div>
    </section>
  );
}

function ReactiveConquestImage({ image, title }: { image: string; title: string }) {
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

// --- MAIN PAGE ---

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
      
      {/* 3D Canvas Background - Fixed across the whole page */}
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

      {/* 1. HERO SECTION */}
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
            <div
              className="relative inline-flex overflow-hidden rounded-sm bg-[#D4AF37] px-8 py-4 text-sm font-bold uppercase tracking-widest text-[rgb(var(--color-primary))]"
            >
              <span className="relative z-10 flex items-center gap-2">
                The journey begins
                <Icon icon="mdi:chevron-double-down" className="w-4 h-4" />
              </span>
              <div className="absolute inset-0 bg-white/12" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. STATS SECTION */}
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

      {/* 3. CAREER TIMELINE SECTION */}
      <CareerTimelineSection />

      {/* 4. WORLD CAREER MAP SECTION */}
      <CareerWorldMapSection />

      {/* 5. CLUBS SECTION (Sticky Scroll Reveal) */}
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
                viewport={{ once: true, margin: "-20%" }}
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

      {/* 6. BALLON D'OR SHELF SECTION */}
      <BallonDorShelfSection />

      {/* 7. GOAL STORM SECTION */}
      <GoalStormSection />

      {/* 8. PHYSICAL STATS SECTION */}
      <PhysicalStatsSection />

      {/* 9. MATCHES SECTION */}
      <MatchesSection />

      {/* 10. ACHIEVEMENTS SECTION (Sticky writing) */}
      <AchievementsWritingSection />

      {/* 11. BALLON D'OR FINAL ASSEMBLY SECTION */}
      <BallonDorAssemblySection />

      {/* 12. FOOTER */}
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
