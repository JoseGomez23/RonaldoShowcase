import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Icon } from '@iconify/react';
import { COPY, EASE_EXPO } from './homeData';

gsap.registerPlugin(ScrollTrigger);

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

export function AchievementsWritingSection() {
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

