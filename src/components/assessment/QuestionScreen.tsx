import { motion } from "framer-motion";
import type { Questionnaire, QuestionNode } from "@/types/questionnaire";
import { slideVariants, pageTransition } from "@/lib/animations";
import { QuestionMeta } from "./QuestionMeta";
import { RubricInputFullscreen } from "./RubricInputFullscreen";
import { YesNoInputFullscreen } from "./YesNoInputFullscreen";
import { RichText } from "@/components/RichText";

interface Props {
  node: QuestionNode;
  questionnaire: Questionnaire;
  onSubmit: (value: string | number) => void;
  onBack: () => void;
  direction: number;
  questionIndex: number;
  totalQuestions: number;
  currentClusterId: string | null;
}

export function QuestionScreen({
  node,
  questionnaire,
  onSubmit,
  onBack,
  direction,
  questionIndex,
  totalQuestions,
  currentClusterId,
}: Props) {
  return (
    <motion.div
      className="h-full flex items-center justify-center px-6"
      custom={direction}
      variants={slideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={pageTransition}
    >
      <div className="w-full max-w-2xl space-y-8">
        <QuestionMeta
          clusterId={currentClusterId}
          articleRef={node.articleRef}
          helpText={node.helpText}
          questionIndex={questionIndex}
          totalQuestions={totalQuestions}
          questionnaire={questionnaire}
        />

        <RichText
          text={node.text}
          className="text-xl sm:text-2xl font-semibold leading-snug space-y-3"
        />

        {node.inputType === "rubric" && (
          <RubricInputFullscreen
            onSubmit={(v) => onSubmit(v)}
            onBack={onBack}
          />
        )}

        {node.inputType === "yes-no" && (
          <YesNoInputFullscreen
            onSubmit={(v) => onSubmit(v)}
            onBack={onBack}
          />
        )}
      </div>
    </motion.div>
  );
}
