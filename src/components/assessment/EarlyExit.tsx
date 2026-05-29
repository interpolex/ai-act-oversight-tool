import { motion } from "framer-motion";
import { CheckCircle } from "lucide-react";
import type { QuestionNode } from "@/types/questionnaire";
import { staggerContainer, staggerItem } from "@/lib/animations";
import { Button } from "@/components/ui/button";
import { RichText } from "@/components/RichText";

interface Props {
  node: QuestionNode | null;
  onReset: () => void;
}

export function EarlyExit({ node, onReset }: Props) {
  return (
    <motion.div
      className="h-full flex items-center justify-center px-6"
      variants={staggerContainer}
      initial="initial"
      animate="animate"
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
    >
      <div className="max-w-md text-center space-y-6">
        <motion.div variants={staggerItem} className="flex justify-center">
          <CheckCircle className="w-16 h-16 text-muted-foreground/40" />
        </motion.div>

        <motion.h2
          variants={staggerItem}
          className="text-2xl font-semibold"
        >
          Article 14 Does Not Apply
        </motion.h2>

        {node && (
          <motion.div
            variants={staggerItem}
            className="text-sm text-muted-foreground leading-relaxed space-y-3 text-left"
          >
            <RichText text={node.text} />
          </motion.div>
        )}

        <motion.div variants={staggerItem} className="pt-4">
          <Button variant="outline" onClick={onReset}>
            Start Over
          </Button>
        </motion.div>
      </div>
    </motion.div>
  );
}
