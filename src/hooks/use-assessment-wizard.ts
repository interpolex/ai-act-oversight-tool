import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import type { Questionnaire, QuestionNode } from "@/types/questionnaire";
import type { HistoryEntry } from "@/engine/conversation-engine";

export type WizardPhase =
  | "welcome"
  | "interstitial"
  | "question"
  | "completing"
  | "results"
  | "early-exit";

export interface WizardState {
  phase: WizardPhase;
  /** The node currently being displayed (question, message, or end). */
  displayNode: QuestionNode | null;
  /** Current cluster id (null during scoping / welcome / results). */
  currentClusterId: string | null;
  /** 1-based index of current question within its cluster. */
  questionIndexInCluster: number;
  /** Total questions in the current cluster. */
  totalQuestionsInCluster: number;
  /** Overall progress 0–1 across all check-item questions. */
  overallProgress: number;
  /** Dismiss the current interstitial. */
  dismissInterstitial: () => void;
  /** Trigger the completion → results transition. */
  showResults: () => void;
}

function findMessageNodes(
  entries: HistoryEntry[],
  nodes: Record<string, QuestionNode>,
  shown: Set<string>,
): string[] {
  const result: string[] = [];
  for (const entry of entries) {
    if (entry.role !== "system") continue;
    const node = nodes[entry.nodeId];
    if (node?.type === "message" && !shown.has(node.id)) {
      result.push(node.id);
    }
  }
  return result;
}

/**
 * Maps the conversation engine onto fullscreen wizard state.
 *
 * Cluster membership for a question node is read from `node.clusterId` in the
 * compiled questionnaire — the Phase 2 schema annotates each question node
 * with its cluster directly.
 */
export function useAssessmentWizard(
  questionnaire: Questionnaire,
  history: HistoryEntry[],
  currentNode: QuestionNode | null,
  isComplete: boolean,
  answers: Record<string, unknown>,
): WizardState {
  const shownMessages = useRef<Set<string>>(new Set());
  const prevHistoryLen = useRef(history.length);

  const [pendingMessages, setPendingMessages] = useState<string[]>(() =>
    findMessageNodes(history, questionnaire.nodes, new Set()),
  );

  const [completionPhase, setCompletionPhase] = useState<
    "none" | "completing" | "results"
  >("none");

  useEffect(() => {
    if (history.length < prevHistoryLen.current) {
      const currentNodeIds = new Set(history.map((h) => h.nodeId));
      for (const id of shownMessages.current) {
        if (!currentNodeIds.has(id)) {
          shownMessages.current.delete(id);
        }
      }
    } else if (history.length > prevHistoryLen.current) {
      const newEntries = history.slice(prevHistoryLen.current);
      const newMsgIds = findMessageNodes(
        newEntries,
        questionnaire.nodes,
        shownMessages.current,
      );

      if (newMsgIds.length > 0) {
        setPendingMessages((prev) => [...prev, ...newMsgIds]);
      }
    }
    prevHistoryLen.current = history.length;
  }, [history, questionnaire.nodes]);

  const dismissInterstitial = useCallback(() => {
    setPendingMessages((prev) => {
      if (prev.length === 0) return prev;
      const [dismissed, ...rest] = prev;
      shownMessages.current.add(dismissed);
      return rest;
    });
  }, []);

  const showResults = useCallback(() => {
    setCompletionPhase("results");
  }, []);

  const clusterInfo = useMemo(() => {
    const scoringNodes = Object.values(questionnaire.nodes).filter(
      (n) => n.type === "question" && n.clusterId,
    );
    const totalScoringQuestions = scoringNodes.length;
    const answeredScoringCount = scoringNodes.filter(
      (n) => n.id in answers,
    ).length;

    const questionsPerCluster: Record<string, QuestionNode[]> = {};
    for (const node of scoringNodes) {
      const cid = node.clusterId!;
      if (!questionsPerCluster[cid]) questionsPerCluster[cid] = [];
      questionsPerCluster[cid].push(node);
    }

    return { totalScoringQuestions, answeredScoringCount, questionsPerCluster };
  }, [questionnaire.nodes, answers]);

  const currentClusterId = currentNode?.clusterId ?? null;

  let questionIndexInCluster = 0;
  let totalQuestionsInCluster = 0;

  if (currentClusterId && clusterInfo.questionsPerCluster[currentClusterId]) {
    const clusterQuestions = clusterInfo.questionsPerCluster[currentClusterId];
    totalQuestionsInCluster = clusterQuestions.length;
    const idx = clusterQuestions.findIndex((n) => n.id === currentNode?.id);
    questionIndexInCluster = idx >= 0 ? idx + 1 : 0;
  }

  const overallProgress =
    clusterInfo.totalScoringQuestions > 0
      ? clusterInfo.answeredScoringCount / clusterInfo.totalScoringQuestions
      : 0;

  let phase: WizardPhase;

  if (completionPhase === "results") {
    phase = "results";
  } else if (
    completionPhase === "completing" ||
    (isComplete && completionPhase === "none")
  ) {
    if (completionPhase === "none" && isComplete) {
      const lastSystemEntry = [...history]
        .reverse()
        .find((h) => h.role === "system");
      const lastNode = lastSystemEntry
        ? questionnaire.nodes[lastSystemEntry.nodeId]
        : null;
      if (lastNode?.id === "scope-not-applicable") {
        phase = "early-exit";
      } else {
        phase = "completing";
      }
    } else {
      phase = "completing";
    }
  } else if (pendingMessages.length > 0) {
    const msgNodeId = pendingMessages[0];
    const msgNode = questionnaire.nodes[msgNodeId];
    if (msgNode?.id === questionnaire.entryNodeId) {
      phase = "welcome";
    } else {
      phase = "interstitial";
    }
  } else if (currentNode?.type === "question") {
    phase = "question";
  } else {
    phase = "welcome";
  }

  let displayNode: QuestionNode | null = null;
  if (phase === "welcome") {
    displayNode = questionnaire.nodes[questionnaire.entryNodeId] ?? null;
  } else if (phase === "interstitial" && pendingMessages.length > 0) {
    displayNode = questionnaire.nodes[pendingMessages[0]] ?? null;
  } else if (phase === "question") {
    displayNode = currentNode;
  } else if (phase === "early-exit") {
    displayNode = questionnaire.nodes["scope-not-applicable"] ?? null;
  }

  return {
    phase,
    displayNode,
    currentClusterId,
    questionIndexInCluster,
    totalQuestionsInCluster,
    overallProgress,
    dismissInterstitial,
    showResults,
  };
}
