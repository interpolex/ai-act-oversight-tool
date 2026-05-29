import type {
  Questionnaire,
  Answer,
  Cluster,
  ClusterApplicability,
} from "@/types/questionnaire";
import type {
  ComplianceResult,
  ClusterVerdict,
  ItemVerdict,
  AdvisoryFlag,
  GlobalStatus,
} from "@/types/scoring";
import {
  blockingPreconditionIds,
  evaluateAllItems,
  evaluateGatingPreconditions,
} from "./scoring-engine";
import { collectAdvisories } from "./softgoal-engine";

/** Run the full Phase 2 compliance evaluation. */
export function evaluateCompliance(
  questionnaire: Questionnaire,
  answers: Record<string, Answer>,
): ComplianceResult {
  // 1. Evaluate gating preconditions.
  const gating = evaluateGatingPreconditions(
    questionnaire.gatingPreconditions,
    questionnaire.nodes,
    answers,
  );
  const blockingIds = blockingPreconditionIds(gating);

  // 2. Evaluate every check item.
  const itemsByCluster = evaluateAllItems(questionnaire, answers, blockingIds);

  // 3. Roll items up into cluster verdicts.
  const clusterVerdicts = questionnaire.clusters.map((cluster) =>
    buildClusterVerdict(
      cluster,
      itemsByCluster.get(cluster.id) ?? [],
      answers,
    ),
  );

  // 4. Determine global verdict via AND across applicable clusters.
  const status = computeGlobalStatus(clusterVerdicts);
  const rationale = buildGlobalRationale(status, clusterVerdicts, gating);

  // 5. Collect advisory flags (Tier 3 items + scope notes; softgoals live in their own tab).
  const globalAdvisories = collectAdvisories();

  return {
    status,
    rationale,
    clusterVerdicts,
    gatingPreconditions: gating,
    advisories: globalAdvisories,
    timestamp: new Date().toISOString(),
  };
}

function buildClusterVerdict(
  cluster: Cluster,
  items: ItemVerdict[],
  answers: Record<string, Answer>,
): ClusterVerdict {
  // Skip clusters whose applicability condition is not met.
  if (!isClusterApplicable(cluster.applicability, answers)) {
    return {
      clusterId: cluster.id,
      label: cluster.label,
      articleRef: cluster.articleRef,
      decomposition: cluster.decomposition,
      status: "not-applicable",
      items,
      decisiveItems: [],
      advisories: clusterAdvisories(items),
      rationale: "Cluster does not apply to this system.",
    };
  }

  // Tier 3 items don't affect the cluster verdict — separate them.
  const scored = items.filter((it) => it.status !== "advisory");
  const advisories = clusterAdvisories(items);

  // OR clusters: pass if any scored item passes; suspended only if none pass and at least one is suspended.
  if (cluster.decomposition === "OR") {
    const passing = scored.filter((it) => it.status === "pass");
    if (passing.length > 0) {
      return {
        clusterId: cluster.id,
        label: cluster.label,
        articleRef: cluster.articleRef,
        decomposition: cluster.decomposition,
        status: "pass",
        items,
        decisiveItems: passing.map((it) => it.elementId),
        advisories,
        rationale: `Satisfied via ${passing.map((it) => it.elementId).join(", ")}.`,
      };
    }
    const suspended = scored.filter((it) => it.status === "suspended");
    if (suspended.length === scored.length && suspended.length > 0) {
      return {
        clusterId: cluster.id,
        label: cluster.label,
        articleRef: cluster.articleRef,
        decomposition: cluster.decomposition,
        status: "suspended",
        items,
        decisiveItems: suspended.map((it) => it.elementId),
        advisories,
        rationale: "All alternatives are suspended due to missing preconditions.",
      };
    }
    return {
      clusterId: cluster.id,
      label: cluster.label,
      articleRef: cluster.articleRef,
      decomposition: cluster.decomposition,
      status: "fail",
      items,
      decisiveItems: scored.map((it) => it.elementId),
      advisories,
      rationale: "No alternative under this cluster passes its tier threshold.",
    };
  }

  // AND clusters: any suspended → suspended; any failing → fail; else pass.
  const suspended = scored.filter((it) => it.status === "suspended");
  if (suspended.length > 0) {
    return {
      clusterId: cluster.id,
      label: cluster.label,
      articleRef: cluster.articleRef,
      decomposition: cluster.decomposition,
      status: "suspended",
      items,
      decisiveItems: suspended.map((it) => it.elementId),
      advisories,
      rationale: `Suspended: ${suspended.map((it) => it.elementId).join(", ")} could not be assessed.`,
    };
  }
  const failing = scored.filter((it) => it.status === "fail");
  if (failing.length > 0) {
    return {
      clusterId: cluster.id,
      label: cluster.label,
      articleRef: cluster.articleRef,
      decomposition: cluster.decomposition,
      status: "fail",
      items,
      decisiveItems: failing.map((it) => it.elementId),
      advisories,
      rationale: `Failing: ${failing.map((it) => it.elementId).join(", ")} did not meet the tier threshold.`,
    };
  }

  // No scored items and no advisories → suspended (treat as not yet answered).
  if (scored.length === 0) {
    return {
      clusterId: cluster.id,
      label: cluster.label,
      articleRef: cluster.articleRef,
      decomposition: cluster.decomposition,
      status: "suspended",
      items,
      decisiveItems: [],
      advisories,
      rationale: "No scored items recorded for this cluster.",
    };
  }

  return {
    clusterId: cluster.id,
    label: cluster.label,
    articleRef: cluster.articleRef,
    decomposition: cluster.decomposition,
    status: "pass",
    items,
    decisiveItems: scored.map((it) => it.elementId),
    advisories,
    rationale: "All scored items meet their tier threshold.",
  };
}

function isClusterApplicable(
  applicability: ClusterApplicability | undefined,
  answers: Record<string, Answer>,
): boolean {
  if (!applicability) return true;
  const ans = answers[applicability.nodeId];
  if (!ans) return false;
  return String(ans.value) === String(applicability.value);
}

function clusterAdvisories(items: ItemVerdict[]): AdvisoryFlag[] {
  const flags: AdvisoryFlag[] = [];

  for (const item of items) {
    if (item.status !== "advisory") continue;
    flags.push({
      sourceId: item.elementId,
      label: item.label,
      articleRef: item.articleRef,
      message:
        item.advisoryNote ??
        "Behavioural or proportionality obligation — manual review required.",
      kind: "behavioural",
    });
  }

  return flags;
}

function computeGlobalStatus(verdicts: ClusterVerdict[]): GlobalStatus {
  const applicable = verdicts.filter((v) => v.status !== "not-applicable");
  if (applicable.some((v) => v.status === "fail")) return "fail";
  if (applicable.some((v) => v.status === "suspended")) return "suspended";
  if (applicable.length === 0) return "suspended";
  return "provisional-pass";
}

function buildGlobalRationale(
  status: GlobalStatus,
  verdicts: ClusterVerdict[],
  gating: ComplianceResult["gatingPreconditions"],
): string {
  const failing = verdicts.filter((v) => v.status === "fail");
  const suspended = verdicts.filter((v) => v.status === "suspended");

  if (status === "fail") {
    return `Failing cluster${failing.length === 1 ? "" : "s"}: ${failing
      .map((v) => v.label)
      .join("; ")}.`;
  }

  if (status === "suspended") {
    const blocking = gating.filter((g) => g.status !== "pass");
    if (blocking.length > 0) {
      return `Suspended: missing precondition${blocking.length === 1 ? "" : "s"} ${blocking
        .map((b) => b.preconditionId)
        .join(", ")}.`;
    }
    return `Suspended: ${suspended.map((v) => v.label).join("; ")}.`;
  }

  return "All scored Article 14 obligations meet their tier threshold; advisories below remain outside the verified scope.";
}
