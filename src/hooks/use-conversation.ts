import { useReducer, useCallback } from "react";
import type { Questionnaire, Answer } from "@/types/questionnaire";
import {
  conversationReducer,
  initConversation,
} from "@/engine/conversation-engine";

export function useConversation(questionnaire: Questionnaire) {
  const [state, dispatch] = useReducer(
    conversationReducer,
    questionnaire,
    initConversation,
  );

  const submitAnswer = useCallback((value: string | number) => {
    if (!state.currentNodeId) return;
    const answer: Answer = {
      nodeId: state.currentNodeId,
      value,
      timestamp: Date.now(),
    };
    dispatch({ type: "SUBMIT_ANSWER", answer });
  }, [state.currentNodeId]);

  const goBack = useCallback(() => {
    dispatch({ type: "GO_BACK" });
  }, []);

  const currentNode = state.currentNodeId
    ? questionnaire.nodes[state.currentNodeId]
    : null;

  return {
    history: state.history,
    currentNode,
    isComplete: state.isComplete,
    answers: state.answers,
    submitAnswer,
    goBack,
  };
}
