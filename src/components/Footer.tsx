import { motion } from 'framer-motion';
import { Icon } from '@iconify/react';

const CHAPTERS = [
  { num: '01', title: 'Sporting CP', label: 'The Genesis' },
  { num: '02', title: 'Manchester United', label: 'The Transformation' },
  { num: '03', title: 'Real Madrid', label: 'The Peak' },
  { num: '04', title: 'Juventus', label: 'The Conquest' },
  { num: '05', title: 'Al Nassr', label: 'The Global Empire' },
];

const SOCIALS = [
  { icon: 'mdi:instagram', label: 'Instagram' },
  { icon: 'mdi:twitter', label: 'X (Twitter)' },
  { icon: 'mdi:youtube', label: 'YouTube' },
];

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative bg-[rgb(var(--color-primary))] text-[rgb(var(--color-primary-fg))] overflow-hidden pt-32 pb-12 border-t border-[rgb(var(--color-primary-fg))/0.05]">
      {/* Background Cinematic Glow */}
      <div 
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[80vw] h-[500px] bg-[rgb(var(--color-primary-fg))/0.03] blur-[120px] rounded-full pointer-events-none"
        aria-hidden="true"
      />

      {/* Infinite Marquee */}
      <div className="relative w-full overflow-hidden flex items-center select-none pointer-events-none mb-24">
        <motion.div
          className="flex whitespace-nowrap"
          animate={{ x: ['0%', '-50%'] }}
          transition={{ repeat: Infinity, ease: 'linear', duration: 40 }}
        >
          {[...Array(2)].map((_, i) => (
            <div key={i} className="flex items-center">
              <span className="text-[12vw] font-display font-black uppercase tracking-tighter text-[rgb(var(--color-primary-fg))/0.03] px-8 leading-none">
                CRISTIANO RONALDO
              </span>
              <span className="text-[12vw] font-display font-black uppercase tracking-tighter text-[rgb(var(--color-primary-fg))/0.03] px-8 leading-none">
                DOS SANTOS AVEIRO
              </span>
            </div>
          ))}
        </motion.div>
        
        {/* Overlay gradient to fade edges of marquee */}
        <div className="absolute inset-0 bg-gradient-to-r from-[rgb(var(--color-primary))] via-transparent to-[rgb(var(--color-primary))] pointer-events-none" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-16 md:gap-8 mb-24">
          
          {/* Brand & Manifesto Column */}
          <div className="md:col-span-5 flex flex-col justify-between">
            <div>
              <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight mb-6">
                CR7<br />LEGACY
              </h1>
              <p className="font-body text-[rgb(var(--color-primary-fg))/0.6] text-sm md:text-base leading-relaxed max-w-md">
                Witness the evolution of a football god. An immersive, cinematic journey through the goals, the glory, and the relentless pursuit of perfection.
              </p>
            </div>
            
            <div className="mt-12">
              <button 
                onClick={scrollToTop}
                className="group inline-flex items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-[rgb(var(--color-primary-fg))/0.5] hover:text-[rgb(var(--color-primary-fg))] transition-colors"
              >
                <span className="flex items-center justify-center w-8 h-8 rounded-full border border-[rgb(var(--color-primary-fg))/0.1] group-hover:border-[rgb(var(--color-primary-fg))/0.4] transition-colors">
                  <Icon icon="mdi:arrow-up" className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
                </span>
                Return to Pitch
              </button>
            </div>
          </div>

          {/* Chapters Navigation */}
          <div className="md:col-span-4">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-[rgb(var(--color-primary-fg))/0.4] mb-8">
              The Conquests
            </h2>
            <ul className="space-y-5">
              {CHAPTERS.map((chapter) => (
                <li key={chapter.title}>
                  <div className="flex items-baseline gap-4 text-[rgb(var(--color-primary-fg))/0.6]">
                    <span className="font-mono text-[10px] opacity-50">
                      {chapter.num}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-display text-sm md:text-base uppercase tracking-widest font-medium">
                        {chapter.title}
                      </span>
                      <span className="mt-1 font-body text-xs opacity-50">
                        {chapter.label}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect & Meta */}
          <div className="md:col-span-3">
            <div className="space-y-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[rgb(var(--color-primary-fg))/0.4]">
                Data Sources
              </div>
              <div className="font-body text-xs text-[rgb(var(--color-primary-fg))/0.5] leading-relaxed">
                Statistics updated as of current season. Trophies and records reflect official UEFA and FIFA documentation.
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-[rgb(var(--color-primary-fg))/0.1] flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[rgb(var(--color-primary-fg))/0.4] text-center md:text-left max-w-2xl leading-relaxed">
            CR7 Legacy Experience. A cinematic tribute to Cristiano Ronaldo. <br className="hidden md:block" />
            Not affiliated with Cristiano Ronaldo, his official brand, or any associated football clubs.
          </p>
          
          <div className="flex items-center gap-6 font-mono text-[10px] uppercase tracking-[0.2em] text-[rgb(var(--color-primary-fg))/0.4]">
            <span>&copy; {new Date().getFullYear()}</span>
            <span className="w-1 h-1 rounded-full bg-[rgb(var(--color-primary-fg))/0.2]" aria-hidden="true" />
            <span>All Rights Reserved</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
