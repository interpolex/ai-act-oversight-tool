import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { evaluateCompliance } from "@/engine/evaluator";
import type {
  Answer,
  Cluster,
  CheckItemDefinition,
  GatingPreconditionDefinition,
  Questionnaire,
} from "@/types/questionnaire";
import type { ClusterVerdict, ComplianceResult } from "@/types/scoring";

const ans = (nodeId: string, value: string | number): Answer => ({
  nodeId,
  value,
  timestamp: 0,
});

const cluster = (
  id: string,
  decomposition: "AND" | "OR",
  applicability?: Cluster["applicability"],
): Cluster => ({
  id,
  label: `Cluster ${id}`,
  articleRef: "Art.14",
  decomposition,
  applicability,
});

const checkItem = (
  elementId: string,
  clusterId: string,
  tier: 1 | 2 | 3,
  requiresPreconditions?: string[],
): CheckItemDefinition => ({
  elementId,
  clusterId,
  tier,
  label: elementId,
  articleRef: "Art.14",
  nodeId: `node-${elementId}`,
  requiresPreconditions,
});

const precond = (
  preconditionId: string,
  tier: 1 | 2,
): GatingPreconditionDefinition => ({
  preconditionId,
  label: preconditionId,
  articleRef: "Art.14",
  tier,
  nodeId: `node-${preconditionId}`,
  affectsClusters: [],
});

function makeQuestionnaire(opts: {
  clusters: Cluster[];
  checkItems: CheckItemDefinition[];
  gatingPreconditions?: GatingPreconditionDefinition[];
}): Questionnaire {
  return {
    id: "test",
    title: "test",
    description: "",
    version: "1",
    entryNodeId: "x",
    nodes: {},
    clusters: opts.clusters,
    goalTree: { goals: {} },
    gatingPreconditions: opts.gatingPreconditions ?? [],
    checkItems: opts.checkItems,
  } as Questionnaire;
}

const verdict = (result: ComplianceResult, clusterId: string): ClusterVerdict =>
  result.clusterVerdicts.find((v) => v.clusterId === clusterId)!;

describe("evaluateCompliance — AND clusters", () => {
  it("passes when every scored item passes (global provisional-pass)", () => {
    const q = makeQuestionnaire({
      clusters: [cluster("c1", "AND")],
      checkItems: [checkItem("A", "c1", 1), checkItem("B", "c1", 1)],
    });
    const result = evaluateCompliance(q, {
      "node-A": ans("node-A", "yes"),
      "node-B": ans("node-B", "yes"),
    });
    expect(verdict(result, "c1").status).toBe("pass");
    expect(result.status).toBe("provisional-pass");
  });

  it("fails when any scored item fails (global fail)", () => {
    const q = makeQuestionnaire({
      clusters: [cluster("c1", "AND")],
      checkItems: [checkItem("A", "c1", 1), checkItem("B", "c1", 1)],
    });
    const result = evaluateCompliance(q, {
      "node-A": ans("node-A", "yes"),
      "node-B": ans("node-B", "no"),
    });
    const v = verdict(result, "c1");
    expect(v.status).toBe("fail");
    expect(v.decisiveItems).toContain("B");
    expect(result.status).toBe("fail");
  });

  it("suspends when an item is unanswered", () => {
    const q = makeQuestionnaire({
      clusters: [cluster("c1", "AND")],
      checkItems: [checkItem("A", "c1", 1), checkItem("B", "c1", 1)],
    });
    const result = evaluateCompliance(q, { "node-A": ans("node-A", "yes") });
    expect(verdict(result, "c1").status).toBe("suspended");
    expect(result.status).toBe("suspended");
  });

  it("prefers suspended over fail within a cluster (suspended-first)", () => {
    const q = makeQuestionnaire({
      clusters: [cluster("c1", "AND")],
      checkItems: [checkItem("A", "c1", 1), checkItem("B", "c1", 1)],
    });
    // A unanswered → suspended; B "no" → fail. Cluster must be suspended, not fail.
    const result = evaluateCompliance(q, { "node-B": ans("node-B", "no") });
    expect(verdict(result, "c1").status).toBe("suspended");
  });
});

describe("evaluateCompliance — OR clusters", () => {
  it("passes when any alternative passes", () => {
    const q = makeQuestionnaire({
      clusters: [cluster("c1", "OR")],
      checkItems: [checkItem("A", "c1", 1), checkItem("B", "c1", 1)],
    });
    const result = evaluateCompliance(q, {
      "node-A": ans("node-A", "yes"),
      "node-B": ans("node-B", "no"),
    });
    const v = verdict(result, "c1");
    expect(v.status).toBe("pass");
    expect(v.decisiveItems).toEqual(["A"]);
  });

  it("suspends only when every alternative is suspended", () => {
    const q = makeQuestionnaire({
      clusters: [cluster("c1", "OR")],
      checkItems: [checkItem("A", "c1", 1), checkItem("B", "c1", 1)],
    });
    const result = evaluateCompliance(q, {}); // both unanswered → suspended
    expect(verdict(result, "c1").status).toBe("suspended");
  });

  it("fails when no alternative passes and not all are suspended", () => {
    const q = makeQuestionnaire({
      clusters: [cluster("c1", "OR")],
      checkItems: [checkItem("A", "c1", 1), checkItem("B", "c1", 1)],
    });
    // A "no" → fail; B unanswered → suspended. Mixed, none pass → fail.
    const result = evaluateCompliance(q, { "node-A": ans("node-A", "no") });
    expect(verdict(result, "c1").status).toBe("fail");
  });
});

describe("evaluateCompliance — applicability", () => {
  it("marks a cluster not-applicable when its condition is unmet", () => {
    const q = makeQuestionnaire({
      clusters: [
        cluster("c1", "AND"),
        cluster("bio", "AND", { nodeId: "scope", value: "yes" }),
      ],
      checkItems: [checkItem("A", "c1", 1), checkItem("X", "bio", 1)],
    });
    const result = evaluateCompliance(q, {
      "node-A": ans("node-A", "yes"),
      // scope unanswered → bio not applicable
    });
    expect(verdict(result, "bio").status).toBe("not-applicable");
    // A not-applicable cluster does not block a global pass.
    expect(result.status).toBe("provisional-pass");
  });

  it("suspends globally when no cluster is applicable", () => {
    const q = makeQuestionnaire({
      clusters: [cluster("bio", "AND", { nodeId: "scope", value: "yes" })],
      checkItems: [checkItem("X", "bio", 1)],
    });
    const result = evaluateCompliance(q, {});
    expect(result.status).toBe("suspended");
  });
});

describe("evaluateCompliance — advisories", () => {
  it("excludes Tier 3 items from the verdict and surfaces them as advisories", () => {
    const q = makeQuestionnaire({
      clusters: [cluster("c1", "AND")],
      checkItems: [checkItem("T8", "c1", 3)],
    });
    const result = evaluateCompliance(q, { "node-T8": ans("node-T8", "yes") });
    const v = verdict(result, "c1");
    // Only an advisory item → nothing scored → suspended.
    expect(v.status).toBe("suspended");
    expect(v.advisories.map((a) => a.sourceId)).toContain("T8");
  });

  it("always attaches the Article 14 scope advisory to the result", () => {
    const q = makeQuestionnaire({
      clusters: [cluster("c1", "AND")],
      checkItems: [checkItem("A", "c1", 1)],
    });
    const result = evaluateCompliance(q, { "node-A": ans("node-A", "yes") });
    expect(result.advisories.map((a) => a.sourceId)).toContain("scope-art14");
    expect(typeof result.timestamp).toBe("string");
  });
});

describe("evaluateCompliance — global status precedence", () => {
  it("a confirmed cluster failure outranks a suspended cluster (fail-first)", () => {
    const q = makeQuestionnaire({
      clusters: [cluster("c1", "AND"), cluster("c2", "AND")],
      checkItems: [checkItem("A", "c1", 1), checkItem("B", "c2", 1)],
    });
    // c1 fails, c2 suspended (unanswered). Global must be fail.
    const result = evaluateCompliance(q, { "node-A": ans("node-A", "no") });
    expect(verdict(result, "c1").status).toBe("fail");
    expect(verdict(result, "c2").status).toBe("suspended");
    expect(result.status).toBe("fail");
  });
});

describe("evaluateCompliance — gating precondition integration", () => {
  it("cascades a failed precondition into a suspended item and cluster", () => {
    const q = makeQuestionnaire({
      clusters: [cluster("c1", "AND")],
      checkItems: [checkItem("T5", "c1", 2, ["R1"])],
      gatingPreconditions: [precond("R1", 1)],
    });
    const result = evaluateCompliance(q, {
      "node-R1": ans("node-R1", "no"), // precondition absent
      "node-T5": ans("node-T5", 3), // would pass on its own
    });
    const item = verdict(result, "c1").items.find((i) => i.elementId === "T5")!;
    expect(item.status).toBe("suspended");
    expect(item.blockingPreconditions).toEqual(["R1"]);
    expect(verdict(result, "c1").status).toBe("suspended");
    expect(result.status).toBe("suspended");
  });
});

describe("evaluateCompliance — real Article 14 questionnaire", () => {
  const q: Questionnaire = JSON.parse(
    readFileSync("public/questionnaires/article14.json", "utf8"),
  );

  it("wires up against the compiled model with six clusters", () => {
    const result = evaluateCompliance(q, {});
    expect(result.clusterVerdicts).toHaveLength(6);
  });

  it("suspends everything and excludes the biometric cluster when nothing is answered", () => {
    const result = evaluateCompliance(q, {});
    expect(result.status).toBe("suspended");
    // Biometric cluster gated behind scope-q2 = yes → not applicable with no answers.
    expect(verdict(result, "cluster-biometric").status).toBe("not-applicable");
  });
});
