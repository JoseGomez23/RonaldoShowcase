const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export const COPY = {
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

export const EASE_EXPO = [0.16, 1, 0.3, 1] as const;
export const INITIAL_PAGE_REVEAL_VARIANTS = {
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
export const BALLON_DOR_SHELF_ITEMS = [
  { index: 0, revealAt: 0.08, phase: 0 },
  { index: 1, revealAt: 0.24, phase: 0.8 },
  { index: 2, revealAt: 0.4, phase: 1.6 },
  { index: 3, revealAt: 0.56, phase: 2.4 },
  { index: 4, revealAt: 0.72, phase: 3.2 },
] as const;
export const BALLON_DOR_SHELF_REVEAL_DURATION = 0.22;
export const CHAMPIONS_LEAGUE_SHELF_ITEMS = [
  { index: 0, passAt: 0.14, phase: 0.15, lane: -0.06 },
  { index: 1, passAt: 0.26, phase: 0.9, lane: 0.06 },
  { index: 2, passAt: 0.38, phase: 1.65, lane: -0.02 },
  { index: 3, passAt: 0.5, phase: 2.4, lane: 0.08 },
  { index: 4, passAt: 0.62, phase: 3.15, lane: -0.08 },
] as const;
export const CHAMPIONS_LEAGUE_SHELF_PASS_DURATION = 0.4;
export const CAREER_TIMELINE_ITEMS = [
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
export const CAREER_MAP_STOPS = [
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
export const CAREER_MAP_ROUTE_PATH =
  'M366 279 L425 234 L446 178 L465 252 L516 221 L662 306';
export const CAREER_MAP_ROUTE_SEGMENTS = CAREER_MAP_STOPS.slice(1).map((stop, index) => {
  const start = CAREER_MAP_STOPS[index];
  return {
    start,
    end: stop,
    length: Math.hypot(stop.x - start.x, stop.y - start.y),
  };
});
export const CAREER_MAP_ROUTE_LENGTH = CAREER_MAP_ROUTE_SEGMENTS.reduce((total, segment) => total + segment.length, 0);
export const CAREER_MAP_STOP_PROGRESS = CAREER_MAP_STOPS.map((_, index) => {
  if (index === 0) return 0;

  const distance = CAREER_MAP_ROUTE_SEGMENTS
    .slice(0, index)
    .reduce((total, segment) => total + segment.length, 0);

  return distance / Math.max(1, CAREER_MAP_ROUTE_LENGTH);
});
export const CAREER_MAP_SCROLL_START_HOLD = 0;
export const CAREER_MAP_SCROLL_END_HOLD = 0;
export const getCareerMapRouteProgressFromScroll = (scrollProgress: number) => {
  const travelRange = 1 - CAREER_MAP_SCROLL_START_HOLD - CAREER_MAP_SCROLL_END_HOLD;
  return clamp01((scrollProgress - CAREER_MAP_SCROLL_START_HOLD) / travelRange);
};
export const getCareerMapScrollProgressFromRoute = (routeProgress: number) => {
  const travelRange = 1 - CAREER_MAP_SCROLL_START_HOLD - CAREER_MAP_SCROLL_END_HOLD;
  return CAREER_MAP_SCROLL_START_HOLD + clamp01(routeProgress) * travelRange;
};
export const getCareerMapRoutePoint = (rawProgress: number) => {
  const progress = clamp01(rawProgress);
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
export const getCareerMapProgressStartOffset = (stage: HTMLElement) => {
  return Math.max(0, stage.offsetTop - window.innerHeight * 0.16);
};
export const PHYSICAL_STATS = [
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
export const PHYSICAL_REVEAL_IMAGE = '/images/ronaldo_jump.jpeg';
export const PHYSICAL_REVEAL_FALLBACK_IMAGE = '/images/ronaldo_champions_madrid.jpg';
export const MATCH_MILESTONES = [
  { value: '1200+', label: 'Senior appearances', detail: 'Club and country, season after season.' },
  { value: '90K+', label: 'Minutes of pressure', detail: 'A full career lived under floodlights.' },
  { value: '5', label: 'Top leagues & stages', detail: 'Portugal, England, Spain, Italy, Saudi Arabia, and Europe.' },
  { value: '22+', label: 'Professional seasons', detail: 'Longevity built on discipline and reinvention.' },
] as const;
export const MATCH_LEDGER_ROWS = Array.from({ length: 12 }, (_, index) => ({
  label: `${(index + 1) * 100}`,
  delay: index * 0.045,
}));
export const INITIAL_LOADING_ASSETS = [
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

