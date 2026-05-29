import type { Answer, Questionnaire } from "@/types/questionnaire";
import { Tier2Labels, type Tier2LevelValue } from "@/types/scoring";

interface ExportedAnswer {
  id: string;
  articleRef: string;
  tier: 1 | 2 | 3;
  label: string;
  nodeId: string;
  question: string;
  answer: string | number | null;
  answerLabel: string;
}

interface ExportPayload {
  exportedAt: string;
  questionnaireId: string;
  questionnaireVersion: string;
  gatingPreconditions: ExportedAnswer[];
  checkItems: ExportedAnswer[];
}

function formatAnswer(
  answer: Answer | undefined,
  tier: 1 | 2 | 3,
): { value: string | number | null; label: string } {
  if (!answer) return { value: null, label: "Not answered" };
  if (tier === 2) {
    const n = Number(answer.value);
    const label = Tier2Labels[n as Tier2LevelValue];
    return { value: n, label: label ? `${n} — ${label}` : String(answer.value) };
  }
  if (tier === 1) {
    const v = String(answer.value).toLowerCase();
    if (v === "yes") return { value: "yes", label: "Yes" };
    if (v === "no") return { value: "no", label: "No" };
    return { value: answer.value, label: String(answer.value) };
  }
  return { value: answer.value, label: String(answer.value) };
}

export function buildAnswerExport(
  questionnaire: Questionnaire,
  answers: Record<string, Answer>,
): ExportPayload {
  const gatingPreconditions = questionnaire.gatingPreconditions.map((g) => {
    const node = questionnaire.nodes[g.nodeId];
    const { value, label } = formatAnswer(answers[g.nodeId], g.tier);
    return {
      id: g.preconditionId,
      articleRef: g.articleRef,
      tier: g.tier,
      label: g.label,
      nodeId: g.nodeId,
      question: node?.text ?? "",
      answer: value,
      answerLabel: label,
    };
  });

  const checkItems = questionnaire.checkItems.map((c) => {
    const node = questionnaire.nodes[c.nodeId];
    const { value, label } = formatAnswer(answers[c.nodeId], c.tier);
    return {
      id: c.elementId,
      articleRef: c.articleRef,
      tier: c.tier,
      label: c.label,
      nodeId: c.nodeId,
      question: node?.text ?? "",
      answer: value,
      answerLabel: label,
    };
  });

  return {
    exportedAt: new Date().toISOString(),
    questionnaireId: questionnaire.id,
    questionnaireVersion: questionnaire.version,
    gatingPreconditions,
    checkItems,
  };
}

export function downloadAnswerExport(
  questionnaire: Questionnaire,
  answers: Record<string, Answer>,
): void {
  const payload = buildAnswerExport(questionnaire, answers);
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const date = new Date().toISOString().slice(0, 10);
  const filename = `${questionnaire.id}-answers-${date}.json`;

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
