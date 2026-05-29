import type { Variants, Transition } from "framer-motion";

/** Standard page transition timing */
export const pageTransition: Transition = {
  type: "tween",
  duration: 0.4,
  ease: [0.32, 0.72, 0, 1],
};

/** Slide variants — pass direction as custom prop (+1 forward, -1 backward) */
export const slideVariants: Variants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 80 : -80,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -80 : 80,
    opacity: 0,
  }),
};

/** More dramatic cluster transition */
export const clusterTransition: Transition = {
  type: "tween",
  duration: 0.5,
  ease: [0.32, 0.72, 0, 1],
};

export const clusterVariants: Variants = {
  enter: {
    x: 120,
    opacity: 0,
    scale: 0.97,
  },
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: {
    x: -120,
    opacity: 0,
    scale: 0.97,
  },
};

/** Stagger container — apply to parent, children use staggerItem */
export const staggerContainer: Variants = {
  initial: {},
  animate: {
    transition: { staggerChildren: 0.08 },
  },
};

export const staggerItem: Variants = {
  initial: { opacity: 0, y: 16 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.32, 0.72, 0, 1] },
  },
};

/** Fade-only variant for overlays / results */
export const fadeVariants: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0 },
};

export const fadeTransition: Transition = {
  duration: 0.3,
  ease: "easeInOut",
};

/** Progress bar spring */
export const progressSpring: Transition = {
  type: "spring",
  stiffness: 100,
  damping: 20,
};

/** Cluster accent colors keyed by cluster id */
export const clusterColors: Record<string, string> = {
  "cluster-delivery": "var(--color-slate-500)",
  "cluster-monitoring": "var(--color-blue-500)",
  "cluster-bias": "var(--color-amber-500)",
  "cluster-interpretation": "var(--color-violet-500)",
  "cluster-intervention": "var(--color-emerald-500)",
  "cluster-biometric": "var(--color-rose-500)",
};

/** Tailwind class tokens for cluster accents */
export const clusterAccent: Record<
  string,
  { text: string; bg: string; border: string; ring: string }
> = {
  "cluster-delivery": {
    text: "text-slate-500",
    bg: "bg-slate-500/10",
    border: "border-slate-500/30",
    ring: "ring-slate-500/20",
  },
  "cluster-monitoring": {
    text: "text-blue-500",
    bg: "bg-blue-500/10",
    border: "border-blue-500/30",
    ring: "ring-blue-500/20",
  },
  "cluster-bias": {
    text: "text-amber-500",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
    ring: "ring-amber-500/20",
  },
  "cluster-interpretation": {
    text: "text-violet-500",
    bg: "bg-violet-500/10",
    border: "border-violet-500/30",
    ring: "ring-violet-500/20",
  },
  "cluster-intervention": {
    text: "text-emerald-500",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
    ring: "ring-emerald-500/20",
  },
  "cluster-biometric": {
    text: "text-rose-500",
    bg: "bg-rose-500/10",
    border: "border-rose-500/30",
    ring: "ring-rose-500/20",
  },
};

/** Short label for a cluster id (e.g. "cluster-monitoring" → "Mon."). */
export function clusterLetter(clusterId: string): string {
  const map: Record<string, string> = {
    "cluster-delivery": "Del.",
    "cluster-monitoring": "Mon.",
    "cluster-bias": "Bias",
    "cluster-interpretation": "Int.",
    "cluster-intervention": "Ovr.",
    "cluster-biometric": "Bio.",
  };
  return map[clusterId] ?? clusterId.replace("cluster-", "");
}
