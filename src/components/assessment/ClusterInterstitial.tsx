import { motion } from "framer-motion";
import type { Questionnaire, QuestionNode } from "@/types/questionnaire";
import { useKeyboardNav } from "@/hooks/use-keyboard-nav";
import {
  clusterVariants,
  clusterTransition,
  clusterAccent,
  clusterLetter,
  staggerContainer,
  staggerItem,
} from "@/lib/animations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RichText } from "@/components/RichText";

interface Props {
  node: QuestionNode;
  questionnaire: Questionnaire;
  onContinue: () => void;
  direction: number;
}

export function ClusterInterstitial({
  node,
  questionnaire,
  onContinue,
}: Props) {
  useKeyboardNav({ onConfirm: onContinue });

  // Find the cluster this message belongs to. Message ids follow the pattern
  // `msg-cluster-<suffix>` where the cluster id is `cluster-<suffix>`.
  const cluster = questionnaire.clusters.find((c) => {
    const suffix = node.id.replace("msg-cluster-", "");
    return c.id === `cluster-${suffix}`;
  });

  const clusterId = cluster?.id ?? "";
  const accent = clusterAccent[clusterId];
  const letter = cluster ? clusterLetter(clusterId) : "";

  // Count check items belonging to this cluster.
  const questionCount = cluster
    ? questionnaire.checkItems.filter((c) => c.clusterId === clusterId).length
    : 0;

  // Special handling for biometric section
  const isBiometric = node.id === "msg-cluster-biometric";

  return (
    <motion.div
      className="h-full flex items-center justify-center px-6"
      variants={clusterVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={clusterTransition}
    >
      <motion.div
        className="relative max-w-lg text-center space-y-6"
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
        {/* Large background letter */}
        {!isBiometric && letter && (
          <motion.div
            className={`absolute inset-0 flex items-center justify-center pointer-events-none select-none ${accent?.text ?? "text-primary"}`}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.07 }}
            transition={{ type: "spring", stiffness: 100, damping: 15 }}
          >
            <span className="text-[12rem] font-black leading-none">
              {letter}
            </span>
          </motion.div>
        )}

        {/* Cluster name */}
        <motion.h2
          variants={staggerItem}
          className="relative text-2xl font-bold tracking-tight"
        >
          {cluster?.label ?? node.title ?? (isBiometric ? "Biometric Verification" : "")}
        </motion.h2>

        {/* Article reference */}
        {(cluster?.articleRef || node.articleRef) && (
          <motion.div variants={staggerItem} className="relative">
            <Badge variant="outline" className="text-sm p-3">
              {cluster?.articleRef ?? node.articleRef}
            </Badge>
          </motion.div>
        )}

        {/* Description */}
        <motion.div
          variants={staggerItem}
          className="relative text-sm text-muted-foreground leading-relaxed max-w-md mx-auto text-left space-y-3"
        >
          <RichText text={node.text} />
        </motion.div>

        {/* Decorative line */}
        <motion.div
          className={`h-px mx-auto ${accent?.text ? accent.text.replace("text-", "bg-") : "bg-primary"}`}
          initial={{ scaleX: 0, opacity: 0.3 }}
          animate={{ scaleX: 1, opacity: 0.3 }}
          transition={{ duration: 0.6, delay: 0.3, ease: [0.32, 0.72, 0, 1] }}
          style={{ maxWidth: "12rem" }}
        />

        {/* Question count */}
        {questionCount > 0 && (
          <motion.p
            variants={staggerItem}
            className="relative text-xs text-muted-foreground/60"
          >
            {questionCount} question{questionCount !== 1 ? "s" : ""}
          </motion.p>
        )}

        {/* Continue button */}
        <motion.div variants={staggerItem} className="relative pt-2">
          <Button variant="outline" onClick={onContinue} className="px-8">
            Continue
          </Button>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
