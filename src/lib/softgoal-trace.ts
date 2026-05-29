import type {
  Questionnaire,
  SoftgoalDefinition,
} from "@/types/questionnaire";
import type {
  ComplianceResult,
  ContributionType,
  ItemStatus,
  ClusterStatus,
} from "@/types/scoring";

export type ElementStatus = ItemStatus | ClusterStatus | "unknown";

export type ElementKind = "goal" | "task" | "resource";

export interface SoftgoalContribution {
  softgoalId: string;
  softgoalLabel: string;
  type: ContributionType;
}

export interface SoftgoalContributor {
  elementId: string;
  elementLabel: string;
  elementKind: ElementKind;
  type: ContributionType;
  status: ElementStatus;
}

export interface SoftgoalEntry {
  id: string;
  label: string;
  articleRef: string;
  category: SoftgoalDefinition["category"];
  note?: string;
  contributors: SoftgoalContributor[];
}

function elementKindOf(id: string): ElementKind {
  if (id.startsWith("G")) return "goal";
  if (id.startsWith("T")) return "task";
  if (id.startsWith("R")) return "resource";
  return "goal";
}

function findItemStatus(
  elementId: string,
  result: ComplianceResult,
): ItemStatus | undefined {
  for (const cv of result.clusterVerdicts) {
    const item = cv.items.find((it) => it.elementId === elementId);
    if (item) return item.status;
  }
  return undefined;
}

function findClusterStatus(
  clusterId: string,
  result: ComplianceResult,
): ClusterStatus | undefined {
  return result.clusterVerdicts.find((cv) => cv.clusterId === clusterId)?.status;
}

function findPreconditionStatus(
  id: string,
  result: ComplianceResult,
): ItemStatus | undefined {
  return result.gatingPreconditions.find((g) => g.preconditionId === id)?.status;
}

/**
 * AND aggregation over a set of element statuses.
 *
 * Mirrors the authoritative cluster verdict (evaluator.ts:buildClusterVerdict):
 * advisory items are excluded from the decision; a goal whose items are all
 * advisory resolves to "advisory". Precedence differs by scope:
 *   - within a single cluster (failFirst = false): suspended outranks fail, so a
 *     partially-unassessable goal suspends rather than declaring a premature
 *     fail — matching the within-cluster AND in evaluator.ts.
 *   - across clusters (failFirst = true): a confirmed fail outranks suspended,
 *     matching the global verdict (evaluator.ts:computeGlobalStatus).
 */
function andStatus(statuses: ElementStatus[], failFirst: boolean): ElementStatus {
  if (statuses.length === 0) return "unknown";
  if (statuses.some((s) => s === "unknown")) return "unknown";
  if (statuses.every((s) => s === "not-applicable")) return "not-applicable";
  const scored = statuses.filter(
    (s) => s !== "not-applicable" && s !== "advisory",
  );
  if (scored.length === 0) return "advisory";
  if (failFirst) {
    if (scored.some((s) => s === "fail")) return "fail";
    if (scored.some((s) => s === "suspended")) return "suspended";
  } else {
    if (scored.some((s) => s === "suspended")) return "suspended";
    if (scored.some((s) => s === "fail")) return "fail";
  }
  return "pass";
}

/**
 * OR aggregation: any passing alternative wins; otherwise suspended only when
 * every scored alternative is suspended, else fail. Matches the OR branch of
 * evaluator.ts:buildClusterVerdict (used for cluster-biometric / G11).
 */
function orStatus(statuses: ElementStatus[]): ElementStatus {
  if (statuses.some((s) => s === "pass")) return "pass";
  if (statuses.length === 0) return "unknown";
  if (statuses.every((s) => s === "not-applicable")) return "not-applicable";
  const applicable = statuses.filter((s) => s !== "not-applicable");
  if (applicable.some((s) => s === "unknown")) return "unknown";
  const scored = applicable.filter((s) => s !== "advisory");
  if (scored.length === 0) return "advisory";
  if (scored.every((s) => s === "suspended")) return "suspended";
  return "fail";
}

/** The set of cluster ids reachable through a goal's leaf descendants. */
function descendantClusterIds(
  goalId: string,
  questionnaire: Questionnaire,
  acc: Set<string> = new Set(),
): Set<string> {
  const goal = questionnaire.goalTree.goals[goalId];
  if (!goal) return acc;
  if (goal.clusterId) acc.add(goal.clusterId);
  if (goal.decomposition !== "LEAF") {
    for (const c of goal.children ?? []) {
      descendantClusterIds(c, questionnaire, acc);
    }
  }
  return acc;
}

/** Compute truth state of a goal by walking the goal tree. */
export function goalStatus(
  goalId: string,
  questionnaire: Questionnaire,
  result: ComplianceResult,
): ElementStatus {
  const goal = questionnaire.goalTree.goals[goalId];
  if (!goal) return "unknown";

  if (goal.decomposition === "LEAF") {
    // Preferred: aggregate the goal's specific check items so sibling leaves
    // under one cluster can differ (e.g. G3→[T2] vs G4→[T3, R2, T4]).
    if (goal.items && goal.items.length > 0) {
      return andStatus(
        goal.items.map((id) => findItemStatus(id, result) ?? "unknown"),
        false,
      );
    }
    // Fallbacks for leaves without an explicit item mapping: a check item named
    // exactly like the goal, otherwise the whole-cluster verdict.
    const direct = findItemStatus(goalId, result);
    if (direct) return direct;
    if (goal.clusterId) return findClusterStatus(goal.clusterId, result) ?? "unknown";
    return "unknown";
  }

  if (goal.children && goal.children.length > 0) {
    const childStatuses = goal.children.map((c) =>
      goalStatus(c, questionnaire, result),
    );

    if (goal.decomposition === "AND") {
      // A goal confined to one cluster aggregates like that cluster
      // (suspended-first); a goal spanning clusters aggregates like the global
      // verdict (fail-first).
      const crossCluster = descendantClusterIds(goalId, questionnaire).size > 1;
      return andStatus(childStatuses, crossCluster);
    }

    if (goal.decomposition === "OR") {
      return orStatus(childStatuses);
    }
  }

  if (goal.clusterId) {
    return findClusterStatus(goal.clusterId, result) ?? "unknown";
  }

  return "unknown";
}

/** Compute truth state of a task or resource id (T1..T16 / R1..R6). */
export function taskOrResourceStatus(
  id: string,
  result: ComplianceResult,
): ElementStatus {
  const gp = findPreconditionStatus(id, result);
  if (gp) return gp;
  const item = findItemStatus(id, result);
  if (item) return item;
  return "unknown";
}

/** Status for any element id, dispatching by id prefix. */
export function elementStatus(
  elementId: string,
  questionnaire: Questionnaire,
  result: ComplianceResult,
): ElementStatus {
  if (elementKindOf(elementId) === "goal") {
    return goalStatus(elementId, questionnaire, result);
  }
  return taskOrResourceStatus(elementId, result);
}

/**
 * For a given element id, list every softgoal it directly contributes to.
 * Direct contributions only — no propagation through the goal tree.
 */
export function getElementContributions(
  elementId: string,
  questionnaire: Questionnaire,
): SoftgoalContribution[] {
  const out: SoftgoalContribution[] = [];
  for (const sg of questionnaire.softgoals ?? []) {
    for (const c of sg.contributions) {
      if (c.goalId === elementId) {
        out.push({
          softgoalId: sg.id,
          softgoalLabel: sg.label,
          type: c.type,
        });
      }
    }
  }
  return out;
}

/** Build per-softgoal trace: each softgoal with its contributors and their truth states. */
export function buildSoftgoalTrace(
  questionnaire: Questionnaire,
  result: ComplianceResult,
): SoftgoalEntry[] {
  return (questionnaire.softgoals ?? []).map((sg) => ({
    id: sg.id,
    label: sg.label,
    articleRef: sg.articleRef,
    category: sg.category,
    note: sg.note,
    contributors: sg.contributions.map((c) => {
      const goal = questionnaire.goalTree.goals[c.goalId];
      return {
        elementId: c.goalId,
        elementLabel: goal?.label ?? c.goalId,
        elementKind: elementKindOf(c.goalId),
        type: c.type,
        status: elementStatus(c.goalId, questionnaire, result),
      };
    }),
  }));
}
