import { describe, it, expect } from "vitest";
import {
  scoreTier1,
  scoreTier2,
  isItemPassing,
  evaluateGatingPreconditions,
  blockingPreconditionIds,
  evaluateItem,
  evaluateAllItems,
} from "@/engine/scoring-engine";
import type {
  Answer,
  CheckItemDefinition,
  GatingPreconditionDefinition,
  Questionnaire,
} from "@/types/questionnaire";
import type { GatingPrecondition } from "@/types/scoring";

const ans = (nodeId: string, value: string | number): Answer => ({
  nodeId,
  value,
  timestamp: 0,
});

const precond = (
  preconditionId: string,
  tier: 1 | 2 | 3,
  requiresPreconditions?: string[],
): GatingPreconditionDefinition => ({
  preconditionId,
  label: preconditionId,
  articleRef: "Art.14",
  tier,
  nodeId: `node-${preconditionId}`,
  requiresPreconditions,
  affectsClusters: [],
});

const checkItem = (
  elementId: string,
  tier: 1 | 2 | 3,
  requiresPreconditions?: string[],
  clusterId = "c1",
): CheckItemDefinition => ({
  elementId,
  clusterId,
  tier,
  label: elementId,
  articleRef: "Art.14",
  nodeId: `node-${elementId}`,
  requiresPreconditions,
});

const statusOf = (list: GatingPrecondition[], id: string) =>
  list.find((p) => p.preconditionId === id)!.status;

describe("scoreTier1", () => {
  it("maps yes/no to +/-100 case-insensitively", () => {
    expect(scoreTier1(ans("n", "yes"))).toBe(100);
    expect(scoreTier1(ans("n", "YES"))).toBe(100);
    expect(scoreTier1(ans("n", "no"))).toBe(-100);
    expect(scoreTier1(ans("n", "No"))).toBe(-100);
  });

  it("returns null for missing or unrecognised answers", () => {
    expect(scoreTier1(undefined)).toBeNull();
    expect(scoreTier1(ans("n", "maybe"))).toBeNull();
    expect(scoreTier1(ans("n", ""))).toBeNull();
  });
});

describe("scoreTier2", () => {
  it("maps rubric levels 0..3 to their scores", () => {
    expect(scoreTier2(ans("n", 0))).toBe(-100);
    expect(scoreTier2(ans("n", 1))).toBe(0);
    expect(scoreTier2(ans("n", 2))).toBe(67);
    expect(scoreTier2(ans("n", 3))).toBe(100);
  });

  it("accepts numeric strings", () => {
    expect(scoreTier2(ans("n", "2"))).toBe(67);
  });

  it("returns null for out-of-range, non-numeric, or missing answers", () => {
    expect(scoreTier2(ans("n", 4))).toBeNull();
    expect(scoreTier2(ans("n", -1))).toBeNull();
    expect(scoreTier2(ans("n", "x"))).toBeNull();
    expect(scoreTier2(undefined)).toBeNull();
  });
});

describe("isItemPassing", () => {
  it("requires a perfect score for Tier 1", () => {
    expect(isItemPassing(1, 100)).toBe(true);
    expect(isItemPassing(1, 99)).toBe(false);
    expect(isItemPassing(1, -100)).toBe(false);
  });

  it("requires a score strictly above 50 for Tier 2", () => {
    expect(isItemPassing(2, 67)).toBe(true);
    expect(isItemPassing(2, 51)).toBe(true);
    expect(isItemPassing(2, 50)).toBe(false);
    expect(isItemPassing(2, 0)).toBe(false);
  });

  it("never passes Tier 3 or a null score", () => {
    expect(isItemPassing(3, 100)).toBe(false);
    expect(isItemPassing(1, null)).toBe(false);
    expect(isItemPassing(2, null)).toBe(false);
  });
});

describe("evaluateGatingPreconditions", () => {
  it("suspends an unanswered precondition", () => {
    const result = evaluateGatingPreconditions([precond("R1", 1)], {}, {});
    expect(statusOf(result, "R1")).toBe("suspended");
  });

  it("passes a satisfied Tier 1 precondition and fails an absent one", () => {
    const defs = [precond("R1", 1), precond("R2", 1)];
    const result = evaluateGatingPreconditions(defs, {}, {
      "node-R1": ans("node-R1", "yes"),
      "node-R2": ans("node-R2", "no"),
    });
    expect(statusOf(result, "R1")).toBe("pass");
    expect(statusOf(result, "R2")).toBe("fail");
  });

  it("scores Tier 2 preconditions on the rubric threshold", () => {
    const defs = [precond("P-high", 2), precond("P-low", 2)];
    const result = evaluateGatingPreconditions(defs, {}, {
      "node-P-high": ans("node-P-high", 2), // 67 > 50 → pass
      "node-P-low": ans("node-P-low", 1), //  0 ≤ 50 → fail
    });
    expect(statusOf(result, "P-high")).toBe("pass");
    expect(statusOf(result, "P-low")).toBe("fail");
  });

  it("cascades suspension along R1 → T1 → T2 to a fixpoint, regardless of order", () => {
    // Defined out of dependency order on purpose.
    const defs = [
      precond("T2", 1, ["T1"]),
      precond("T1", 1, ["R1"]),
      precond("R1", 1),
    ];
    // R1 answered "no" (fails); T1 and T2 answered "yes" but depend transitively on R1.
    const result = evaluateGatingPreconditions(defs, {}, {
      "node-R1": ans("node-R1", "no"),
      "node-T1": ans("node-T1", "yes"),
      "node-T2": ans("node-T2", "yes"),
    });
    expect(statusOf(result, "R1")).toBe("fail");
    expect(statusOf(result, "T1")).toBe("suspended");
    expect(statusOf(result, "T2")).toBe("suspended");
    // A cascaded suspension clears the numeric score.
    expect(result.find((p) => p.preconditionId === "T2")!.score).toBeNull();
  });

  it("suspends (not fails) a precondition whose own answer fails but whose dependency is also unmet", () => {
    const defs = [precond("R1", 1), precond("T1", 1, ["R1"])];
    const result = evaluateGatingPreconditions(defs, {}, {
      "node-T1": ans("node-T1", "no"), // would fail on its own
      // R1 unanswered → suspended → blocks T1
    });
    expect(statusOf(result, "R1")).toBe("suspended");
    expect(statusOf(result, "T1")).toBe("suspended");
  });
});

describe("blockingPreconditionIds", () => {
  it("collects every precondition that is not passing", () => {
    const defs = [precond("R1", 1), precond("R2", 1), precond("R3", 1)];
    const result = evaluateGatingPreconditions(defs, {}, {
      "node-R1": ans("node-R1", "yes"), // pass
      "node-R2": ans("node-R2", "no"), // fail
      // R3 unanswered → suspended
    });
    const blocking = blockingPreconditionIds(result);
    expect(blocking.has("R1")).toBe(false);
    expect(blocking.has("R2")).toBe(true);
    expect(blocking.has("R3")).toBe(true);
  });
});

describe("evaluateItem", () => {
  it("reports Tier 3 items as advisory with no score", () => {
    const v = evaluateItem(checkItem("T8", 3), ans("node-T8", "yes"), new Set());
    expect(v.status).toBe("advisory");
    expect(v.score).toBeNull();
  });

  it("suspends an item with a blocking precondition and records it", () => {
    const v = evaluateItem(
      checkItem("T5", 2, ["R3", "R1"]),
      ans("node-T5", 3),
      new Set(["R1"]),
    );
    expect(v.status).toBe("suspended");
    expect(v.blockingPreconditions).toEqual(["R1"]);
  });

  it("prioritises a blocking precondition over a missing answer", () => {
    const v = evaluateItem(checkItem("T5", 2, ["R1"]), undefined, new Set(["R1"]));
    expect(v.status).toBe("suspended");
    expect(v.blockingPreconditions).toEqual(["R1"]);
  });

  it("suspends an unanswered item with no blocking precondition", () => {
    const v = evaluateItem(checkItem("T3", 1), undefined, new Set());
    expect(v.status).toBe("suspended");
    expect(v.rationale).toContain("not been answered");
  });

  it("suspends an item whose answer cannot be scored", () => {
    const v = evaluateItem(checkItem("T3", 1), ans("node-T3", "maybe"), new Set());
    expect(v.status).toBe("suspended");
    expect(v.rationale).toContain("could not be scored");
  });

  it("passes and fails Tier 1 items on the yes/no answer", () => {
    expect(evaluateItem(checkItem("T3", 1), ans("node-T3", "yes"), new Set()).status).toBe("pass");
    expect(evaluateItem(checkItem("T3", 1), ans("node-T3", "no"), new Set()).status).toBe("fail");
  });

  it("passes and fails Tier 2 items on the rubric threshold", () => {
    expect(evaluateItem(checkItem("T5", 2), ans("node-T5", 2), new Set()).status).toBe("pass");
    expect(evaluateItem(checkItem("T5", 2), ans("node-T5", 1), new Set()).status).toBe("fail");
  });
});

describe("evaluateAllItems", () => {
  it("groups item verdicts by cluster", () => {
    const questionnaire = {
      checkItems: [
        checkItem("T2", 1, undefined, "cluster-a"),
        checkItem("T3", 1, undefined, "cluster-a"),
        checkItem("T5", 2, undefined, "cluster-b"),
      ],
    } as unknown as Questionnaire;
    const byCluster = evaluateAllItems(questionnaire, {
      "node-T2": ans("node-T2", "yes"),
      "node-T3": ans("node-T3", "no"),
      "node-T5": ans("node-T5", 3),
    }, new Set());
    expect(byCluster.get("cluster-a")!.map((i) => i.elementId)).toEqual(["T2", "T3"]);
    expect(byCluster.get("cluster-b")!.map((i) => i.elementId)).toEqual(["T5"]);
    expect(byCluster.get("cluster-a")!.find((i) => i.elementId === "T2")!.status).toBe("pass");
  });
});
