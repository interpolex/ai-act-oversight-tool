import { useMemo } from "react";
import { motion } from "framer-motion";
import type { Questionnaire, Answer } from "@/types/questionnaire";
import { clusterColors, progressSpring } from "@/lib/animations";

interface Props {
  questionnaire: Questionnaire;
  answers: Record<string, Answer>;
  currentClusterId: string | null;
}

interface Segment {
  clusterId: string;
  totalQuestions: number;
  answeredQuestions: number;
  color: string;
}

export function ProgressBar({ questionnaire, answers, currentClusterId }: Props) {
  const segments = useMemo(() => {
    const result: Segment[] = [];

    for (const cluster of questionnaire.clusters) {
      // Cluster question count is taken from check items + their question nodes.
      const clusterItems = questionnaire.checkItems.filter(
        (c) => c.clusterId === cluster.id,
      );
      const total = clusterItems.length;
      const answered = clusterItems.filter((c) => c.nodeId in answers).length;

      result.push({
        clusterId: cluster.id,
        totalQuestions: total,
        answeredQuestions: answered,
        color: clusterColors[cluster.id] ?? "var(--color-primary)",
      });
    }

    return result;
  }, [questionnaire, answers]);

  const totalQuestions = segments.reduce((s, seg) => s + seg.totalQuestions, 0);

  if (totalQuestions === 0) return null;

  return (
    <div className="absolute inset-x-0 bottom-0 z-40 h-1 flex bg-muted/30">
      {segments.map((segment) => {
        const segmentWidth = (segment.totalQuestions / totalQuestions) * 100;
        const fillPercent =
          segment.totalQuestions > 0
            ? (segment.answeredQuestions / segment.totalQuestions) * 100
            : 0;

        const isActive = segment.clusterId === currentClusterId;
        const isComplete = segment.answeredQuestions === segment.totalQuestions;

        return (
          <div
            key={segment.clusterId}
            className="relative h-full"
            style={{ width: `${segmentWidth}%` }}
          >
            <motion.div
              className="absolute inset-y-0 left-0"
              style={{
                backgroundColor: segment.color,
                opacity: isComplete ? 0.9 : isActive ? 0.7 : 0.4,
              }}
              initial={{ width: "0%" }}
              animate={{ width: `${fillPercent}%` }}
              transition={progressSpring}
            />
          </div>
        );
      })}
    </div>
  );
}
