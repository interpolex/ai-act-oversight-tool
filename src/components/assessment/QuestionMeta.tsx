import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { clusterAccent, clusterLetter } from "@/lib/animations";
import type { Questionnaire } from "@/types/questionnaire";
import { RichText } from "@/components/RichText";

interface Props {
  clusterId: string | null;
  articleRef?: string;
  helpText?: string;
  questionIndex: number;
  totalQuestions: number;
  questionnaire: Questionnaire;
}

export function QuestionMeta({
  clusterId,
  articleRef,
  helpText,
  questionIndex,
  totalQuestions,
  questionnaire,
}: Props) {
  const [showHelp, setShowHelp] = useState(false);

  const cluster = clusterId
    ? questionnaire.clusters.find((c) => c.id === clusterId)
    : null;
  const accent = clusterId ? clusterAccent[clusterId] : null;
  const letter = clusterId ? clusterLetter(clusterId) : null;

  return (
    <div className="space-y-4">
      {/* Breadcrumb row */}
      <div className="flex items-center gap-3 flex-wrap">
        {cluster && accent && (
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${accent.bg} ${accent.text}`}
          >
            {letter} &mdash; {cluster.label}
            {questionIndex > 0 && totalQuestions > 0 && (
              <span className="opacity-70">
                &middot; {questionIndex} of {totalQuestions}
              </span>
            )}
          </span>
        )}

        {articleRef && (
          <Badge variant="outline" className="text-xs px-3 py-2">
            {articleRef}
          </Badge>
        )}

        {helpText && (
          <button
            onClick={() => setShowHelp((v) => !v)}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Toggle help text"
          >
            <Info className="w-3.5 h-3.5" />
            <span>{showHelp ? "Hide details" : "Learn more"}</span>
          </button>
        )}
      </div>

      {/* Expandable help text */}
      <AnimatePresence>
        {showHelp && helpText && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
            className="overflow-hidden"
          >
            <RichText
              text={helpText}
              className="text-sm text-muted-foreground leading-relaxed pb-2 border-l-2 border-muted pl-4 space-y-2"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
