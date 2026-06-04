import React, { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Icon } from '@iconify/react';
import { CAREER_MAP_ROUTE_LENGTH, CAREER_MAP_ROUTE_PATH, CAREER_MAP_SCROLL_END_HOLD, CAREER_MAP_SCROLL_START_HOLD, CAREER_MAP_STOP_PROGRESS, CAREER_MAP_STOPS, CAREER_TIMELINE_ITEMS, COPY, EASE_EXPO, getCareerMapProgressStartOffset, getCareerMapRoutePoint, getCareerMapRouteProgressFromScroll, getCareerMapScrollProgressFromRoute } from './homeData';

gsap.registerPlugin(ScrollTrigger);

export function CareerTimelineSection() {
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

export function CareerWorldMapSection() {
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
        data-career-map-stage
        className="sticky top-0 mt-8 flex min-h-[100svh] items-center overflow-hidden px-4 py-4 sm:mt-12 sm:px-6 md:px-12 lg:top-16 lg:mt-[10vh] lg:min-h-[calc(100vh-4rem)] lg:px-24 lg:pb-16 lg:pt-6"
      >
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.34fr)] lg:gap-8">
          <div>
            <div className="relative overflow-hidden rounded-sm border border-white/10 bg-[#0d1715]/82 shadow-2xl shadow-black/35 backdrop-blur-xl">
              <div className="absolute left-3 top-3 z-20 rounded-full border border-[#D4AF37]/35 bg-black/30 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-[#D4AF37] backdrop-blur-md sm:left-5 sm:top-5 sm:px-4 sm:py-2 sm:text-[10px] sm:tracking-[0.24em]">
                Route {String(activeIndex + 1).padStart(2, '0')} / {String(CAREER_MAP_STOPS.length).padStart(2, '0')}
              </div>

              <svg
                viewBox="0 0 1000 520"
                role="img"
                aria-label="Cristiano Ronaldo career route world map"
                className="block h-[min(42svh,330px)] min-h-[250px] w-full sm:h-[clamp(330px,52vw,680px)] lg:h-[clamp(430px,48vw,720px)]"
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
              className="border border-white/10 bg-white/[0.055] p-4 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-7"
            >
              <div className="flex items-start gap-4 sm:gap-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/92 p-2 shadow-[0_18px_45px_rgba(0,0,0,0.28)] sm:h-20 sm:w-20 sm:p-3">
                  <img src={activeStop.image} alt="" className="h-full w-full object-contain" loading="lazy" />
                </div>
                <div>
                  <div className="font-mono text-xs uppercase tracking-[0.28em] text-[#D4AF37]">{activeStop.year}</div>
                  <h3 className="mt-1 font-display text-2xl font-bold uppercase tracking-tight text-white sm:mt-2 sm:text-3xl">
                    {activeStop.city}
                  </h3>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-white/48">
                    {activeStop.country}
                  </p>
                </div>
              </div>
              <div className="mt-4 border-l border-[#D4AF37]/45 pl-4 sm:mt-7 sm:pl-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">{activeStop.title}</p>
                <p className="mt-3 text-sm leading-relaxed text-white/68 sm:text-base">{activeStop.note}</p>
              </div>
            </motion.div>

            <div className="mt-3 grid grid-cols-3 gap-1.5 sm:mt-5 sm:gap-2 lg:grid-cols-2">
              {CAREER_MAP_STOPS.map((stop, index) => (
                <button
                  key={`map-stop-${stop.city}`}
                  type="button"
                  onClick={() => scrollToStop(index)}
                  title={stop.city}
                  className={`truncate rounded-sm border px-2 py-2 text-left font-mono text-[9px] uppercase tracking-[0.12em] transition-colors sm:px-3 sm:text-[10px] sm:tracking-[0.18em] ${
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

