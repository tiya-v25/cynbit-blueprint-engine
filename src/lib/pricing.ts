/**
 * Commercial assumptions used by the estimation engine.
 *
 * These are deliberately isolated and documented: they are placeholders for the
 * prototype, NOT Cynbit's real rate card. Cynbit's delivery team would tune
 * them (or load them from the database) without touching engine code.
 */
export const PRICING = {
  /** Blended cost of one person-week (engineering + design + PM share), INR. */
  ratePerPersonWeekInr: 45_000,
  /** Rough INR→USD conversion used only for the secondary display currency. */
  inrPerUsd: 88,
  /** Spread applied around the point estimate to produce an honest range. */
  rangeLow: 0.85,
  rangeHigh: 1.25,
  /** Cross-platform build covering both iOS and Android vs. a single platform. */
  bothMobilePlatformsFactor: 1.35,
  /** Web companion added to a mobile-first project. */
  webCompanionFactor: 1.2,
  /** Effort added for QA, project management and release overhead. */
  overheadFactor: 1.15,
} as const;

/**
 * Share of total calendar time spent in each phase of Cynbit's published
 * "Architectural Lifecycle" (cynbit.in home page, sections 01–06).
 */
export const LIFECYCLE = [
  { key: "discovery", title: "Discovery & audit", share: 0.1 },
  { key: "strategy", title: "Strategy & blueprinting", share: 0.1 },
  { key: "design", title: "High-fidelity design", share: 0.15 },
  { key: "build", title: "Technical implementation", share: 0.45 },
  { key: "qa", title: "Quality & integrity check", share: 0.12 },
  { key: "launch", title: "Deployment & evolution", share: 0.08 },
] as const;
