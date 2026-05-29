import { useMemo } from "react";
import type { Questionnaire, Answer } from "@/types/questionnaire";
import type { ComplianceResult } from "@/types/scoring";
import { evaluateCompliance } from "@/engine/evaluator";

export function useScoring(
  questionnaire: Questionnaire,
  answers: Record<string, Answer>,
  isComplete: boolean,
): ComplianceResult | null {
  return useMemo(() => {
    if (!isComplete) return null;
    return evaluateCompliance(questionnaire, answers);
  }, [questionnaire, answers, isComplete]);
}
