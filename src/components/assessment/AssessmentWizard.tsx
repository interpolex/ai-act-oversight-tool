import { useState, useCallback } from "react";
import { AnimatePresence } from "framer-motion";
import type { Questionnaire } from "@/types/questionnaire";
import { useConversation } from "@/hooks/use-conversation";
import { useScoring } from "@/hooks/use-scoring";
import { useAssessmentWizard } from "@/hooks/use-assessment-wizard";
import { WelcomeScreen } from "./WelcomeScreen";
import { ClusterInterstitial } from "./ClusterInterstitial";
import { QuestionScreen } from "./QuestionScreen";
import { CompletionTransition } from "./CompletionTransition";
import { ResultsFullscreen } from "./ResultsFullscreen";
import { EarlyExit } from "./EarlyExit";
import { ProgressBar } from "./ProgressBar";
import { ArrowLeft } from "lucide-react";

interface Props {
  questionnaire: Questionnaire;
}

export function AssessmentWizard({ questionnaire }: Props) {
  const { history, currentNode, isComplete, answers, submitAnswer, goBack } =
    useConversation(questionnaire);

  const result = useScoring(questionnaire, answers, isComplete);

  const wizard = useAssessmentWizard(
    questionnaire,
    history,
    currentNode,
    isComplete,
    answers,
  );

  // Direction is a UI concern: +1 forward, -1 backward.
  // Set explicitly by the action that triggers the transition.
  const [direction, setDirection] = useState(1);

  const handleBegin = useCallback(() => {
    setDirection(1);
    wizard.dismissInterstitial();
  }, [wizard]);

  const handleContinue = useCallback(() => {
    setDirection(1);
    wizard.dismissInterstitial();
  }, [wizard]);

  const handleSubmit = useCallback(
    (value: string | number) => {
      setDirection(1);
      submitAnswer(value);
    },
    [submitAnswer],
  );

  const handleBack = useCallback(() => {
    setDirection(-1);
    goBack();
  }, [goBack]);

  const handleReset = useCallback(() => {
    window.location.reload();
  }, []);

  const showProgress =
    wizard.phase === "question" || wizard.phase === "interstitial";

  const showBack =
    wizard.phase === "question" && Object.keys(answers).length > 0;

  return (
    <div className="fixed inset-0 bg-background text-foreground overflow-hidden flex flex-col">
      {showProgress && (
        <ProgressBar
          questionnaire={questionnaire}
          answers={answers}
          currentClusterId={wizard.currentClusterId}
        />
      )}

      {showBack && (
        <button
          onClick={handleBack}
          className="fixed top-6 left-6 z-50 p-2 rounded-lg text-muted-foreground/50 hover:text-foreground hover:bg-muted/50 transition-all"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      )}

      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait" custom={direction}>
          {wizard.phase === "welcome" && (
            <WelcomeScreen
              key="welcome"
              node={wizard.displayNode}
              questionnaire={questionnaire}
              onBegin={handleBegin}
            />
          )}

          {wizard.phase === "interstitial" && wizard.displayNode && (
            <ClusterInterstitial
              key={`interstitial-${wizard.displayNode.id}`}
              node={wizard.displayNode}
              questionnaire={questionnaire}
              onContinue={handleContinue}
              direction={direction}
            />
          )}

          {wizard.phase === "question" && wizard.displayNode && (
            <QuestionScreen
              key={`question-${wizard.displayNode.id}`}
              node={wizard.displayNode}
              questionnaire={questionnaire}
              onSubmit={handleSubmit}
              onBack={handleBack}
              direction={direction}
              questionIndex={wizard.questionIndexInCluster}
              totalQuestions={wizard.totalQuestionsInCluster}
              currentClusterId={wizard.currentClusterId}
            />
          )}

          {wizard.phase === "completing" && (
            <CompletionTransition
              key="completing"
              onComplete={wizard.showResults}
            />
          )}

          {wizard.phase === "results" && result && (
            <ResultsFullscreen
              key="results"
              questionnaire={questionnaire}
              answers={answers}
              result={result}
              onReset={handleReset}
            />
          )}

          {wizard.phase === "early-exit" && (
            <EarlyExit
              key="early-exit"
              node={wizard.displayNode}
              onReset={handleReset}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
