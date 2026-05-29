import type { Questionnaire, QuestionNode, Answer, BranchCondition } from "@/types/questionnaire";

export interface HistoryEntry {
  nodeId: string;
  role: "system" | "user";
  text: string;
  articleRef?: string;
  helpText?: string;
  timestamp: number;
}

export interface ConversationState {
  questionnaire: Questionnaire;
  currentNodeId: string | null;
  history: HistoryEntry[];
  answers: Record<string, Answer>;
  isComplete: boolean;
}

export type ConversationAction =
  | { type: "SUBMIT_ANSWER"; answer: Answer }
  | { type: "GO_BACK" };

/** Initialize conversation at the entry node */
export function initConversation(questionnaire: Questionnaire): ConversationState {
  const entryNode = questionnaire.nodes[questionnaire.entryNodeId];
  const state: ConversationState = {
    questionnaire,
    currentNodeId: questionnaire.entryNodeId,
    history: [],
    answers: {},
    isComplete: false,
  };

  if (entryNode) {
    state.history.push({
      nodeId: entryNode.id,
      role: "system",
      text: entryNode.text,
      articleRef: entryNode.articleRef,
      helpText: entryNode.helpText,
      timestamp: Date.now(),
    });

    // If entry is a message node, auto-advance
    if (entryNode.type === "message") {
      return autoAdvance(state);
    }
  }

  return state;
}

/** Process a user's answer and advance the conversation */
export function processAnswer(state: ConversationState, answer: Answer): ConversationState {
  const { questionnaire } = state;
  const currentNode = state.currentNodeId ? questionnaire.nodes[state.currentNodeId] : null;
  if (!currentNode || state.isComplete) return state;

  // Record the answer
  const newAnswers = { ...state.answers, [answer.nodeId]: answer };
  const newHistory = [
    ...state.history,
    {
      nodeId: answer.nodeId,
      role: "user" as const,
      text: formatAnswer(currentNode, answer),
      timestamp: answer.timestamp,
    },
  ];

  // Determine next node
  const nextNodeId = resolveNextNode(currentNode, answer, newAnswers);

  if (!nextNodeId) {
    return { ...state, answers: newAnswers, history: newHistory, isComplete: true, currentNodeId: null };
  }

  const nextNode = questionnaire.nodes[nextNodeId];
  if (!nextNode) {
    return { ...state, answers: newAnswers, history: newHistory, isComplete: true, currentNodeId: null };
  }

  // Push the next node's system message
  newHistory.push({
    nodeId: nextNode.id,
    role: "system",
    text: nextNode.text,
    articleRef: nextNode.articleRef,
    helpText: nextNode.helpText,
    timestamp: Date.now(),
  });

  let newState: ConversationState = {
    ...state,
    answers: newAnswers,
    history: newHistory,
    currentNodeId: nextNodeId,
    isComplete: nextNode.type === "end",
  };

  // Auto-advance through message and branch nodes
  if (nextNode.type === "message" || nextNode.type === "branch") {
    newState = autoAdvance(newState);
  }

  return newState;
}

/** Auto-advance through message and branch nodes until we hit a question or end */
function autoAdvance(state: ConversationState): ConversationState {
  let current = state;
  let iterations = 0;
  const maxIterations = 50; // safety limit

  while (iterations < maxIterations) {
    iterations++;
    const node = current.currentNodeId ? current.questionnaire.nodes[current.currentNodeId] : null;
    if (!node) {
      return { ...current, isComplete: true, currentNodeId: null };
    }

    if (node.type === "question") {
      return current; // Stop: user needs to answer
    }

    if (node.type === "end") {
      return { ...current, isComplete: true };
    }

    // For message and branch nodes, resolve the next node
    const nextNodeId = resolveNextNode(node, undefined, current.answers);

    if (!nextNodeId) {
      return { ...current, isComplete: true, currentNodeId: null };
    }

    const nextNode = current.questionnaire.nodes[nextNodeId];
    if (!nextNode) {
      return { ...current, isComplete: true, currentNodeId: null };
    }

    const newHistory = [
      ...current.history,
      {
        nodeId: nextNode.id,
        role: "system" as const,
        text: nextNode.text,
        articleRef: nextNode.articleRef,
        helpText: nextNode.helpText,
        timestamp: Date.now(),
      },
    ];

    current = {
      ...current,
      history: newHistory,
      currentNodeId: nextNodeId,
      isComplete: nextNode.type === "end",
    };

    if (nextNode.type === "end") {
      return current;
    }
  }

  return current;
}

/** Resolve which node comes next based on conditions or default */
function resolveNextNode(
  node: QuestionNode,
  answer: Answer | undefined,
  answers: Record<string, Answer>,
): string | null {
  // Check conditional branches first
  if (node.conditionalNext) {
    for (const branch of node.conditionalNext) {
      if (evaluateCondition(branch.condition, answers, answer)) {
        return branch.targetNodeId;
      }
    }
  }

  // Fall back to default next
  return node.next ?? null;
}

/** Evaluate a branch condition */
export function evaluateCondition(
  condition: BranchCondition,
  answers: Record<string, Answer>,
  currentAnswer?: Answer,
): boolean {
  const targetAnswer = condition.nodeId
    ? answers[condition.nodeId]?.value
    : currentAnswer?.value;

  switch (condition.type) {
    case "answer-equals":
      return String(targetAnswer) === String(condition.value);

    case "answer-gte":
      return Number(targetAnswer) >= Number(condition.value);

    case "answer-lte":
      return Number(targetAnswer) <= Number(condition.value);

    case "answer-in":
      if (Array.isArray(condition.value)) {
        return condition.value.some((v) => String(v) === String(targetAnswer));
      }
      return false;

    case "always":
      return true;

    default:
      return false;
  }
}

/** Format an answer for display in the chat history */
function formatAnswer(node: QuestionNode, answer: Answer): string {
  if (node.inputType === "multiple-choice" && node.options) {
    const selected = node.options.find(
      (o) => o.id === answer.value || o.value === String(answer.value),
    );
    return selected?.label ?? String(answer.value);
  }

  if (node.inputType === "yes-no") {
    return answer.value === "yes" ? "Yes" : "No";
  }

  if (node.inputType === "rubric") {
    const level = Number(answer.value);
    const labels: Record<number, string> = {
      0: "Inadequate",
      1: "Partial",
      2: "Substantial",
      3: "Comprehensive",
    };
    return labels[level] ? `${level} - ${labels[level]}` : String(answer.value);
  }

  return String(answer.value);
}

/** Reducer for useReducer integration */
export function conversationReducer(
  state: ConversationState,
  action: ConversationAction,
): ConversationState {
  switch (action.type) {
    case "SUBMIT_ANSWER":
      return processAnswer(state, action.answer);

    case "GO_BACK": {
      // Find the last user answer and rewind to that point
      const lastUserIdx = [...state.history].reverse().findIndex((h) => h.role === "user");
      if (lastUserIdx === -1) return state;

      const actualIdx = state.history.length - 1 - lastUserIdx;
      const previousNodeId = state.history[actualIdx].nodeId;
      const newHistory = state.history.slice(0, actualIdx);
      const newAnswers = { ...state.answers };
      delete newAnswers[previousNodeId];

      // Find the system message for this question
      const systemMsgIdx = newHistory.length - 1;
      const prevSystemNode = systemMsgIdx >= 0 ? newHistory[systemMsgIdx].nodeId : null;

      return {
        ...state,
        history: newHistory,
        answers: newAnswers,
        currentNodeId: prevSystemNode,
        isComplete: false,
      };
    }

    default:
      return state;
  }
}
