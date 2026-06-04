import React, { useRef, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Float, PresentationControls, MeshTransmissionMaterial, Html, useProgress } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import { motion } from 'framer-motion';
import Canvas from './ThreeCanvas';

function Loader() {
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="flex flex-col items-center justify-center text-[rgb(var(--color-primary-fg))] font-mono text-xs tracking-widest uppercase">
        <div className="w-32 h-[1px] bg-[rgb(var(--color-primary-fg)/0.2)] mb-3 overflow-hidden rounded-full">
          <div
            className="h-full bg-[#D4AF37] transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="opacity-70">Loading Asset {progress.toFixed(0)}%</span>
      </div>
    </Html>
  );
}

function GoldenTrophy() {
  const groupRef = useRef<THREE.Group>(null!);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.rotation.y = Math.sin(t / 5) * Math.PI * 0.5;
    groupRef.current.rotation.z = Math.cos(t / 5) * Math.PI * 0.1;
  });

  return (
    <Float speed={1.5} rotationIntensity={0.8} floatIntensity={1.5}>
      <group ref={groupRef}>
        {/* Inner Golden Core - Represents the Ballon d'Or / The Ball */}
        <mesh scale={0.85}>
          <icosahedronGeometry args={[1, 3]} />
          <meshStandardMaterial 
            color="#D4AF37" 
            metalness={1} 
            roughness={0.15} 
            envMapIntensity={2}
          />
        </mesh>
        
        {/* Outer Glass Shell - Represents the legacy and cinematic lens */}
        <mesh scale={1.3}>
          <torusKnotGeometry args={[1, 0.25, 128, 32]} />
          <MeshTransmissionMaterial
            backside
            samples={4}
            thickness={0.8}
            chromaticAberration={0.08}
            anisotropy={0.2}
            distortion={0.3}
            distortionScale={0.5}
            temporalDistortion={0.1}
            ior={1.5}
            color="#ffffff"
            roughness={0.05}
          />
        </mesh>
      </group>
    </Float>
  );
}

export default function ModelViewer3D() {
  return (
    <section className="relative w-full h-[90vh] min-h-[700px] bg-[rgb(var(--color-primary))] overflow-hidden flex items-center justify-center border-y border-[rgb(var(--color-primary-fg)/0.05)]">
      {/* Cinematic Background Gradients using Brand Tokens */}
      <div className="absolute inset-0 bg-gradient-to-b from-[rgb(var(--color-primary))] via-[rgb(var(--color-secondary))] to-[rgb(var(--color-primary))] opacity-90" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.08)_0%,transparent_60%)] pointer-events-none" />

      {/* 3D Canvas Area */}
      <div className="absolute inset-0 z-10 cursor-grab active:cursor-grabbing">
        <Canvas camera={{ position: [0, 0, 7], fov: 45 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
          <ambientLight intensity={0.3} />
          <spotLight position={[10, 15, 10]} angle={0.2} penumbra={1} intensity={2.5} color="#ffffff" />
          <spotLight position={[-10, -10, -10]} angle={0.2} penumbra={1} intensity={1} color="#D4AF37" />
          
          <Suspense fallback={<Loader />}>
            <PresentationControls
              global
              config={{ mass: 2, tension: 400 }}
              snap={{ mass: 4, tension: 1000 }}
              rotation={[0, 0.3, 0]}
              polar={[-Math.PI / 3, Math.PI / 3]}
              azimuth={[-Math.PI / 1.2, Math.PI / 1.2]}
            >
              <GoldenTrophy />
            </PresentationControls>
            <Environment preset="studio" />
          </Suspense>

          <EffectComposer disableNormalPass>
            <Bloom luminanceThreshold={0.3} mipmapBlur intensity={1.2} />
            <Noise opacity={0.035} />
            <Vignette eskil={false} offset={0.15} darkness={0.9} />
          </EffectComposer>
        </Canvas>
      </div>

      {/* UI Overlay using Brand Tokens */}
      <div className="relative z-20 pointer-events-none w-full max-w-7xl mx-auto px-6 md:px-12 flex flex-col md:flex-row items-center justify-between h-full py-24">
        
        {/* Left Content */}
        <motion.div
          initial={{ opacity: 0, x: -40, filter: 'blur(10px)' }}
          whileInView={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-lg mt-auto md:mt-0 self-start md:self-center"
        >
          <div className="flex items-center gap-3 mb-6">
            <span className="h-px w-8 bg-[#D4AF37]" />
            <span className="text-[rgb(var(--color-primary-fg))] font-mono text-xs uppercase tracking-[0.3em] opacity-80">
              Interactive Archive
            </span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-display font-bold text-[rgb(var(--color-primary-fg))] uppercase tracking-tighter leading-[0.9] mb-6">
            The Golden <br /> Standard
          </h1>
          
          <p className="text-[rgb(var(--color-muted-fg))] text-base md:text-lg leading-relaxed mb-8 max-w-md">
            Five times crowned the best in the world. Drag to interact with an abstract representation of a legacy built on relentless dedication and unmatched brilliance.
          </p>
          
          <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full border border-[rgb(var(--color-primary-fg)/0.15)] bg-[rgb(var(--color-surface-fg)/0.2)] backdrop-blur-md text-[rgb(var(--color-primary-fg))] font-mono text-[11px] uppercase tracking-widest shadow-2xl shadow-black/20">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] animate-pulse" />
            3D Experience Active
          </div>
        </motion.div>

        {/* Right Content - Large Typography */}
        <motion.div
          initial={{ opacity: 0, x: 40, filter: 'blur(10px)' }}
          whileInView={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          className="hidden md:flex flex-col items-end text-right self-end md:self-center"
        >
          <div className="text-[rgb(var(--color-primary-fg))] font-display text-[12rem] leading-none font-black tracking-tighter opacity-5 select-none">
            05
          </div>
          <div className="text-[rgb(var(--color-primary-fg))] font-mono text-sm uppercase tracking-[0.4em] mt-[-40px] mr-4 opacity-60">
            Ballon d'Or
          </div>
        </motion.div>
        
      </div>
      
      {/* Bottom Gradient Fade */}
      <div className="absolute bottom-0 inset-x-0 h-32 bg-gradient-to-t from-[rgb(var(--color-primary))] to-transparent pointer-events-none z-10" />
    </section>
  );
}
