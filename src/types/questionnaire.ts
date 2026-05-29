import type { Tier } from "./scoring";

/** The root questionnaire document. */
export interface Questionnaire {
  id: string;
  title: string;
  description: string;
  version: string;
  clusters: Cluster[];
  nodes: Record<string, QuestionNode>;
  entryNodeId: string;
  goalTree: GoalTree;
  /** Cross-cutting preconditions evaluated before cluster items. */
  gatingPreconditions: GatingPreconditionDefinition[];
  /** Items grouped under each cluster, with tier and element id. */
  checkItems: CheckItemDefinition[];
  /** Resources (R1..R6) referenced by tasks. */
  resources?: ResourceDefinition[];
  /** Softgoals (advisory only, never affect the numeric verdict). */
  softgoals?: SoftgoalDefinition[];
}

/** A compliance cluster (Phase 2 grouping). */
export interface Cluster {
  id: string;
  label: string;
  articleRef: string;
  /** AND across items by default; OR for the Delivery and Biometric clusters. */
  decomposition: "AND" | "OR";
  /** When set, the cluster only applies if the named answer matches the value. */
  applicability?: ClusterApplicability;
  /** Description shown on the cluster interstitial. */
  description?: string;
}

export interface ClusterApplicability {
  /** Node id whose answer determines applicability. */
  nodeId: string;
  /** Value that must match for the cluster to apply. */
  value: string;
}

/** A single check item that produces a verdict. */
export interface CheckItemDefinition {
  /** Stable identifier — same as the GRL element id (e.g. "G3", "T13"). */
  elementId: string;
  /** Cluster this item belongs to. */
  clusterId: string;
  /** Phase 1 tier assignment. */
  tier: Tier;
  /** Human-readable label. */
  label: string;
  articleRef: string;
  /** Question node that supplies the assessor's input for this item. */
  nodeId: string;
  /** When set, item is suspended if any of these preconditions are absent. */
  requiresPreconditions?: string[];
}

/** Cross-cutting gating precondition (T1..T4, R1, R2). */
export interface GatingPreconditionDefinition {
  preconditionId: string;
  label: string;
  articleRef: string;
  tier: Tier;
  /** Question node that supplies the answer. */
  nodeId: string;
  /**
   * Other gating preconditions that must be passing for this one to be
   * assessable. When any is not passing, this precondition is suspended and
   * the suspension cascades to its own dependents (e.g. R1 → T1 → T2).
   */
  requiresPreconditions?: string[];
  /**
   * Cluster ids whose items are suspended when this precondition is absent.
   * Derived by the compiler from the transitive requiresPreconditions graph —
   * not authored in config.yaml — so it cannot drift from what drives scoring.
   * Used for the dependency diagram; suspension itself is driven by each item's
   * requiresPreconditions.
   */
  affectsClusters: string[];
}

/** Resource definition (R1..R6). */
export interface ResourceDefinition {
  resourceId: string;
  label: string;
  articleRef: string;
  /** Question node that confirms the resource exists. */
  nodeId: string;
}

/** A single node in the conversation tree. */
export interface QuestionNode {
  id: string;
  type: "question" | "message" | "branch" | "end";
  text: string;
  /** Optional heading shown above the body — used by message nodes that aren't tied to a cluster. */
  title?: string;
  helpText?: string;
  articleRef?: string;
  /** Tier-1 questions use yes-no; tier-2 questions use rubric (4-level). */
  inputType?: "yes-no" | "rubric" | "multiple-choice" | "text";
  options?: AnswerOption[];
  rubricConfig?: RubricConfig;
  next?: string;
  conditionalNext?: ConditionalNext[];
  /** Cluster id used for navigation/progress display (not authoritative for scoring). */
  clusterId?: string;
}

export interface AnswerOption {
  id: string;
  label: string;
  value: string;
}

/** Configuration for the Tier-2 rubric input. */
export interface RubricConfig {
  /** Optional descriptions per level (0=Inadequate .. 3=Comprehensive). */
  descriptions?: Record<number, string>;
}

export interface ConditionalNext {
  condition: BranchCondition;
  targetNodeId: string;
}

export interface BranchCondition {
  type: "answer-equals" | "answer-gte" | "answer-lte" | "answer-in" | "always";
  nodeId?: string;
  value?: string | number | (string | number)[];
}

export interface GoalTree {
  goals: Record<string, GoalNode>;
}

export interface GoalNode {
  id: string;
  label: string;
  articleRef: string;
  decomposition: "AND" | "OR" | "LEAF";
  children?: string[];
  parentId?: string;
  clusterId?: string;
  /**
   * For LEAF goals: the specific check-item element ids this goal maps to
   * within its cluster. Lets sibling leaves under one cluster resolve to
   * distinct truth states (e.g. G3→[T2] vs G4→[T3, R2, T4]) instead of both
   * collapsing to the whole-cluster verdict. Must all belong to clusterId.
   */
  items?: string[];
}

export interface Answer {
  nodeId: string;
  value: string | number;
  timestamp: number;
}

/** Softgoal definition kept for advisory rendering. */
export interface SoftgoalDefinition {
  id: string;
  label: string;
  articleRef: string;
  category: "RISK" | "QUALITY";
  contributions: Array<{
    goalId: string;
    type: "Make" | "Help" | "Some+" | "Hurt";
  }>;
  /** Plain-language note shown alongside the advisory flag. */
  note?: string;
}
