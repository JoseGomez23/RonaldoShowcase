import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface Marquee3dProps {
  className?: string;
}

const ROW_1 = [
  "SPORTING CP",
  "MANCHESTER UNITED",
  "REAL MADRID",
  "JUVENTUS",
  "AL NASSR"
];

const ROW_2 = [
  "900+ CAREER GOALS",
  "5 BALLON D'OR",
  "5 CHAMPIONS LEAGUE",
  "EURO 2016 WINNER"
];

const ROW_3 = [
  "THE BICYCLE KICK",
  "THE CALMA",
  "KNUCKLEBALL",
  "SIUUU"
];

interface MarqueeTrackProps {
  items: string[];
  reverse?: boolean;
  speed?: number;
  outline?: boolean;
}

function MarqueeTrack({ items, reverse = false, speed = 40, outline = false }: MarqueeTrackProps) {
  // Quadruple the items to ensure a perfectly seamless infinite loop across ultra-wide screens
  const content = [...items, ...items, ...items, ...items];

  return (
    <div className="flex w-max overflow-hidden">
      <motion.div
        initial={{ x: reverse ? '-50%' : '0%' }}
        animate={{ x: reverse ? '0%' : '-50%' }}
        transition={{ duration: speed, repeat: Infinity, ease: 'linear' }}
        className="flex w-max items-center gap-8 md:gap-12 px-4 md:px-6 will-change-transform"
      >
        {content.map((item, i) => (
          <div key={i} className="flex items-center gap-8 md:gap-12">
            <span
              className={cn(
                "text-5xl md:text-7xl lg:text-8xl font-display font-black uppercase tracking-tighter whitespace-nowrap",
                outline
                  ? "text-transparent opacity-60"
                  : "text-[rgb(var(--color-primary-fg))] opacity-90 drop-shadow-lg"
              )}
              style={outline ? { WebkitTextStroke: '2px rgb(var(--color-primary-fg))' } : {}}
            >
              {item}
            </span>
            <span className="text-3xl md:text-4xl text-[rgb(var(--color-primary-fg))] opacity-40" aria-hidden="true">
              ✦
            </span>
          </div>
        ))}
      </motion.div>
    </div>
  );
}

export default function Marquee3d({ className }: Marquee3dProps) {
  return (
    <section 
      className={cn(
        "relative flex h-[70vh] min-h-[600px] w-full flex-col items-center justify-center overflow-hidden bg-[rgb(var(--color-primary))] text-[rgb(var(--color-primary-fg))]", 
        className
      )}
      aria-label="Career Highlights Marquee"
    >
      {/* Cinematic Background Texture */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <img
          src="/images/stadium.jpg"
          alt=""
          className="h-full w-full object-cover opacity-30"
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-[rgb(var(--color-primary))]/80 mix-blend-multiply" />
      </div>

      {/* Gradient Vignette Overlays for fading edges */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-[rgb(var(--color-primary))] to-transparent z-10" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-[rgb(var(--color-primary))] to-transparent z-10" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-[rgb(var(--color-primary))] to-transparent z-10" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[rgb(var(--color-primary))] to-transparent z-10" />

      {/* 3D Transformed Container */}
      <div className="relative z-0 w-full flex justify-center items-center perspective-[1200px]">
        <div
          className="flex flex-col gap-6 md:gap-10 w-[150vw] md:w-[120vw]"
          style={{
            transform: "rotateX(20deg) rotateY(-15deg) rotateZ(-4deg)",
            transformStyle: "preserve-3d",
          }}
        >
          <MarqueeTrack items={ROW_1} speed={60} outline />
          <MarqueeTrack items={ROW_2} reverse speed={50} />
          <MarqueeTrack items={ROW_3} speed={65} outline />
          <MarqueeTrack items={ROW_1} reverse speed={55} />
        </div>
      </div>
    </section>
  );
}
