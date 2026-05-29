import type { AdvisoryFlag } from "@/types/scoring";

export function collectAdvisories(): AdvisoryFlag[] {
  return [
    {
      sourceId: "scope-art14",
      label: "Scope boundary",
      articleRef: "Art.14",
      message:
        "Assessment is bounded to Article 14. Adjacent obligations (Art.13(3), Art.26(5), Annex IV) require separate review.",
      kind: "scope",
    },
  ];
}
