/**
 * Phase 2 scoring types.
 *
 * Items are partitioned into three tiers and scored on a -100..+100 scale.
 * Cluster verdicts apply AND-logic across items (with explicit OR exceptions
 * for Art.14(3) and Art.14(5)). Gating preconditions can suspend items.
 * Softgoals and Tier 3 items are advisory only and never contribute to a
 * numeric verdict.
 */

/** Article 14 obligations partition into three testability tiers. */
export type Tier = 1 | 2 | 3;

/** Tier-2 rubric levels (assessor judgment about evidence quality). */
export const Tier2Level = {
  Inadequate: 0,
  Partial: 1,
  Substantial: 2,
  Comprehensive: 3,
} as const;
export type Tier2LevelValue = (typeof Tier2Level)[keyof typeof Tier2Level];

/** Numeric score (-100..+100) assigned to each Tier 2 rubric level. */
export const Tier2Scores: Record<Tier2LevelValue, number> = {
  0: -100,
  1: 0,
  2: 67,
  3: 100,
};

export const Tier2Labels: Record<Tier2LevelValue, string> = {
  0: "Inadequate",
  1: "Partial",
  2: "Substantial",
  3: "Comprehensive",
};

/** Tier 1 binary score: artifact exists / does not exist. */
export const Tier1PresentScore = 100;
export const Tier1AbsentScore = -100;

/** Pass thresholds per tier (a Tier 1 item must score 100; Tier 2 must score >50). */
export const Tier1PassThreshold = 100;
export const Tier2PassThreshold = 50;

/** Verdict for a single check item. */
export type ItemStatus =
  | "pass"
  | "fail"
  | "suspended"
  | "advisory"
  | "not-applicable";

export interface ItemVerdict {
  /** Identifier of the GRL element being checked (e.g. "G3", "T5", "T13"). */
  elementId: string;
  /** Human-readable label for the item. */
  label: string;
  /** Article 14 clause this item traces to. */
  articleRef: string;
  /** Testability tier assigned in Phase 1. */
  tier: Tier;
  /** Numeric score (-100..+100) for Tier 1 and Tier 2 items; null for Tier 3. */
  score: number | null;
  /** Outcome of the check. */
  status: ItemStatus;
  /** Plain-language summary of why the item received this status. */
  rationale: string;
  /** When suspended, identifiers of the missing gating preconditions. */
  blockingPreconditions?: string[];
  /** Tier 3 advisory text. */
  advisoryNote?: string;
}

/** Verdict for a single cluster. */
export type ClusterStatus = "pass" | "fail" | "suspended" | "not-applicable";

export interface ClusterVerdict {
  clusterId: string;
  label: string;
  articleRef: string;
  /** Decomposition rule applied across items: AND (default) or OR. */
  decomposition: "AND" | "OR";
  status: ClusterStatus;
  items: ItemVerdict[];
  /** Identifiers of items that determined the verdict (failing items, or any passing alternative under OR). */
  decisiveItems: string[];
  /** Tier 3 advisory flags surfaced alongside the cluster verdict. */
  advisories: AdvisoryFlag[];
  /** Plain-language summary describing the cluster outcome. */
  rationale: string;
}

/** A gating precondition (cross-cutting item evaluated before clusters). */
export interface GatingPrecondition {
  preconditionId: string;
  label: string;
  articleRef: string;
  tier: Tier;
  score: number | null;
  status: ItemStatus;
  /** Cluster ids whose items are suspended when this precondition is absent. */
  affectsClusters: string[];
  rationale: string;
}

/** Tier 3 advisory flag (behavioural/proportionality items, softgoal warnings). */
export interface AdvisoryFlag {
  /** Source identifier (e.g. "T8", "SG-4"). */
  sourceId: string;
  label: string;
  articleRef: string;
  /** Why this advisory was raised. */
  message: string;
  /** Optional category tag for UI grouping. */
  kind: "behavioural" | "softgoal" | "scope" | "proportionality";
}

/** Final compliance verdict. */
export type GlobalStatus = "provisional-pass" | "fail" | "suspended";

export interface ComplianceResult {
  status: GlobalStatus;
  /** Plain-language summary of the verdict. */
  rationale: string;
  /** Cluster-level verdicts. */
  clusterVerdicts: ClusterVerdict[];
  /** Cross-cutting gating preconditions evaluated before clusters. */
  gatingPreconditions: GatingPrecondition[];
  /** Tier 3 advisory flags surfaced at the global level (incl. softgoals). */
  advisories: AdvisoryFlag[];
  /** ISO timestamp of when the assessment was produced. */
  timestamp: string;
}

// ── GRL contribution types kept for softgoal advisory rendering ─────────────

export type ContributionType = "Make" | "Help" | "Some+" | "Hurt";

export const ContributionWeights: Record<ContributionType, number> = {
  Make: 1.0,
  Help: 0.5,
  "Some+": 0.25,
  Hurt: -0.25,
};
