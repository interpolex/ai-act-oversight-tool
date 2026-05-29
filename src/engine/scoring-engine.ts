import type {
  Questionnaire,
  Answer,
  QuestionNode,
  CheckItemDefinition,
  GatingPreconditionDefinition,
} from "@/types/questionnaire";
import type {
  ItemVerdict,
  GatingPrecondition,
  Tier,
  Tier2LevelValue,
} from "@/types/scoring";
import {
  Tier1AbsentScore,
  Tier1PresentScore,
  Tier1PassThreshold,
  Tier2PassThreshold,
  Tier2Scores,
} from "@/types/scoring";

/**
 * Resolve a Tier 1 yes/no answer to a -100/+100 score.
 * Returns null when no answer was supplied.
 */
export function scoreTier1(answer: Answer | undefined): number | null {
  if (!answer) return null;
  const v = String(answer.value).toLowerCase();
  if (v === "yes") return Tier1PresentScore;
  if (v === "no") return Tier1AbsentScore;
  return null;
}

/**
 * Resolve a Tier 2 rubric answer (0..3) to a -100..+100 score.
 * Returns null when no answer was supplied.
 */
export function scoreTier2(answer: Answer | undefined): number | null {
  if (!answer) return null;
  const level = Number(answer.value);
  if (!Number.isFinite(level) || level < 0 || level > 3) return null;
  return Tier2Scores[level as Tier2LevelValue];
}

/** True if a Tier 1/2 score crosses its tier-specific pass threshold. */
export function isItemPassing(tier: Tier, score: number | null): boolean {
  if (score === null) return false;
  if (tier === 1) return score >= Tier1PassThreshold;
  if (tier === 2) return score > Tier2PassThreshold;
  return false; // Tier 3 never produces a numeric pass.
}

/** Evaluate every gating precondition, cascading suspensions across dependencies. */
export function evaluateGatingPreconditions(
  defs: GatingPreconditionDefinition[],
  _nodes: Record<string, QuestionNode>,
  answers: Record<string, Answer>,
): GatingPrecondition[] {
  // First pass: score each precondition purely from its own answer.
  const byId = new Map<string, GatingPrecondition>();
  for (const def of defs) {
    const answer = answers[def.nodeId];
    const score =
      def.tier === 1 ? scoreTier1(answer) : scoreTier2(answer);
    const passing = isItemPassing(def.tier, score);

    let status: GatingPrecondition["status"];
    let rationale: string;
    if (!answer) {
      status = "suspended";
      rationale = `Precondition not yet assessed (${def.preconditionId}).`;
    } else if (passing) {
      status = "pass";
      rationale = `Precondition ${def.preconditionId} satisfied.`;
    } else {
      status = "fail";
      rationale =
        def.tier === 1
          ? `Required artifact for ${def.preconditionId} is absent — dependent items cannot be assessed.`
          : `Evidence for ${def.preconditionId} is inadequate — dependent items cannot be assessed.`;
    }

    byId.set(def.preconditionId, {
      preconditionId: def.preconditionId,
      label: def.label,
      articleRef: def.articleRef,
      tier: def.tier,
      score,
      status,
      affectsClusters: def.affectsClusters,
      rationale,
    });
  }

  // Second pass: cascade suspensions. A precondition that itself requires
  // other preconditions is suspended whenever any of them is not passing.
  // Iterate to a fixpoint so chains propagate regardless of definition order
  // (e.g. R1 missing suspends T1, which then suspends T2).
  let changed = true;
  while (changed) {
    changed = false;
    for (const def of defs) {
      const current = byId.get(def.preconditionId)!;
      // Already unassessable — nothing further to cascade onto it.
      if (current.status === "suspended") continue;

      const blocking = (def.requiresPreconditions ?? []).filter((pid) => {
        const dep = byId.get(pid);
        return !dep || dep.status !== "pass";
      });

      if (blocking.length > 0) {
        current.status = "suspended";
        current.score = null;
        current.rationale = `Cannot be assessed: required precondition(s) ${blocking.join(
          ", ",
        )} not satisfied.`;
        changed = true;
      }
    }
  }

  return defs.map((def) => byId.get(def.preconditionId)!);
}

/** Set of precondition ids that are NOT passing (failed or suspended). */
export function blockingPreconditionIds(
  preconditions: GatingPrecondition[],
): Set<string> {
  return new Set(
    preconditions
      .filter((p) => p.status !== "pass")
      .map((p) => p.preconditionId),
  );
}

/** Evaluate a single check item against its tier rules and gating preconditions. */
export function evaluateItem(
  item: CheckItemDefinition,
  answer: Answer | undefined,
  blockingIds: Set<string>,
): ItemVerdict {
  // Tier 3 items are advisory and never receive a numeric verdict.
  if (item.tier === 3) {
    return {
      elementId: item.elementId,
      label: item.label,
      articleRef: item.articleRef,
      tier: item.tier,
      score: null,
      status: "advisory",
      rationale:
        "Behavioural or proportionality obligation — reported as advisory; not part of the scored verdict.",
    };
  }

  // Suspended if any required gating precondition is blocking.
  const blocking = (item.requiresPreconditions ?? []).filter((p) =>
    blockingIds.has(p),
  );
  if (blocking.length > 0) {
    return {
      elementId: item.elementId,
      label: item.label,
      articleRef: item.articleRef,
      tier: item.tier,
      score: null,
      status: "suspended",
      blockingPreconditions: blocking,
      rationale: `Cannot be assessed: missing precondition(s) ${blocking.join(", ")}.`,
    };
  }

  if (!answer) {
    return {
      elementId: item.elementId,
      label: item.label,
      articleRef: item.articleRef,
      tier: item.tier,
      score: null,
      status: "suspended",
      rationale: "Item has not been answered.",
    };
  }

  const score =
    item.tier === 1 ? scoreTier1(answer) : scoreTier2(answer);
  if (score === null) {
    return {
      elementId: item.elementId,
      label: item.label,
      articleRef: item.articleRef,
      tier: item.tier,
      score: null,
      status: "suspended",
      rationale: "Answer could not be scored.",
    };
  }

  const passing = isItemPassing(item.tier, score);
  const rationale = passing
    ? item.tier === 1
      ? "Required artifact or mechanism confirmed."
      : "Evidence assessed as substantial or comprehensive."
    : item.tier === 1
      ? "Required artifact or mechanism is absent."
      : "Evidence assessed as inadequate or only partial.";

  return {
    elementId: item.elementId,
    label: item.label,
    articleRef: item.articleRef,
    tier: item.tier,
    score,
    status: passing ? "pass" : "fail",
    rationale,
  };
}

/** Compute item verdicts for every cluster's items. */
export function evaluateAllItems(
  questionnaire: Questionnaire,
  answers: Record<string, Answer>,
  blockingIds: Set<string>,
): Map<string, ItemVerdict[]> {
  const byCluster = new Map<string, ItemVerdict[]>();
  for (const item of questionnaire.checkItems) {
    const list = byCluster.get(item.clusterId) ?? [];
    list.push(evaluateItem(item, answers[item.nodeId], blockingIds));
    byCluster.set(item.clusterId, list);
  }
  return byCluster;
}
