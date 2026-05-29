import { motion } from "framer-motion";
import { Shield } from "lucide-react";
import { useKeyboardNav } from "@/hooks/use-keyboard-nav";
import { staggerContainer, staggerItem } from "@/lib/animations";
import type { QuestionNode, Questionnaire } from "@/types/questionnaire";
import { Button } from "@/components/ui/button";
import { RichText } from "@/components/RichText";

interface Props {
  node: QuestionNode | null;
  questionnaire: Questionnaire;
  onBegin: () => void;
}

export function WelcomeScreen({ node, questionnaire, onBegin }: Props) {
  useKeyboardNav({ onConfirm: onBegin });

  const questionCount = Object.values(questionnaire.nodes).filter(
    (n) => n.type === "question",
  ).length;
  const estimateMinutes = Math.max(1, Math.ceil(questionCount / 5));

  return (
    <motion.div
      className="h-full flex items-center justify-center px-6"
      variants={staggerContainer}
      initial="initial"
      animate="animate"
      exit={{ opacity: 0, y: -40, transition: { duration: 0.3 } }}
    >
      <div className="max-w-lg text-center space-y-8">
        <motion.div variants={staggerItem} className="flex justify-center">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Shield className="w-8 h-8 text-primary" />
          </div>
        </motion.div>

        <motion.div variants={staggerItem} className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            EU AI Act Article 14
          </h1>
          <p className="text-lg text-muted-foreground">
            Human Oversight Compliance Assessment
          </p>
        </motion.div>

        {node && (
          <motion.div
            variants={staggerItem}
            className="text-sm text-muted-foreground leading-relaxed max-w-md mx-auto text-left space-y-3"
          >
            <RichText text={node.text} />
          </motion.div>
        )}

        <motion.div variants={staggerItem}>
          <Button size="lg" onClick={onBegin} className="px-8">
            Begin Assessment
          </Button>
        </motion.div>

        <motion.p
          variants={staggerItem}
          className="text-xs text-muted-foreground/60"
        >
          ~{estimateMinutes} minutes &middot; {questionCount} questions
        </motion.p>
      </div>
    </motion.div>
  );
}
