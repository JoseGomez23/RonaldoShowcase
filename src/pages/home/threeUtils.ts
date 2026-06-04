import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export const BALLON_DOR_JOURNEY_MUTED_SECTION_IDS = ['trophy-shelf'] as const;
export type BallonDorJourneyMutedBounds = { top: number; bottom: number };

export function getBallonDorJourneyMutedBounds(): BallonDorJourneyMutedBounds[] {
  return BALLON_DOR_JOURNEY_MUTED_SECTION_IDS.flatMap((sectionId) => {
    const section = document.getElementById(sectionId);
    if (!section) return [];

    const top = section.getBoundingClientRect().top + window.scrollY;

    return [{ top, bottom: top + section.offsetHeight }];
  });
}

export function getBallonDorJourneyMuteAmount(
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

export function lerpAngle(from: number, to: number, amount: number) {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + delta * amount;
}

export function preloadInitialAsset(src: string) {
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

export function waitForWindowLoad() {
  if (document.readyState === 'complete') return Promise.resolve();

  return new Promise<void>((resolve) => {
    window.addEventListener('load', () => resolve(), { once: true });
  });
}

export type CanvasPointer = {
  clientX: number;
  clientY: number;
  active: boolean;
};
export type CanvasPointerRef = React.MutableRefObject<CanvasPointer>;

export function useCanvasPointer(): CanvasPointerRef {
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

export function getCanvasPointerInfluence(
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

export type CenteredModel = { object: THREE.Group; visualSize: number; materials: THREE.Material[] };
export type SeparatedBallonDorModel = {
  ball: THREE.Group;
  base: THREE.Group;
  visualSize: number;
  materials: THREE.Material[];
};

export function cloneCenteredModel(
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

export function createSeparatedBallonDorModel(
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

