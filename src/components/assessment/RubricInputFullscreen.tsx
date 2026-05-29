import { useState, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { useKeyboardNav } from "@/hooks/use-keyboard-nav";
import { Tier2Labels } from "@/types/scoring";

interface Props {
  onSubmit: (value: number) => void;
  onBack: () => void;
}

const rubricValues = [0, 1, 2, 3] as const;

const descriptions: Record<number, string> = {
  0: "Inadequate — no evidence or clearly insufficient",
  1: "Partial — some evidence but significant gaps",
  2: "Substantial — meets the obligation with minor gaps",
  3: "Comprehensive — fully addresses the obligation in context",
};

export function RubricInputFullscreen({ onSubmit, onBack }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const submitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSelect = useCallback(
    (value: number) => {
      if (submitTimer.current) clearTimeout(submitTimer.current);
      setSelected(value);
      submitTimer.current = setTimeout(() => onSubmit(value), 400);
    },
    [onSubmit],
  );

  const handleConfirm = useCallback(() => {
    if (selected !== null) {
      if (submitTimer.current) clearTimeout(submitTimer.current);
      onSubmit(selected);
    }
  }, [selected, onSubmit]);

  useKeyboardNav({
    onScale: (v) => {
      if (v >= 0 && v <= 3) handleSelect(v);
    },
    onConfirm: handleConfirm,
    onBack,
  });

  return (
    <div className="flex flex-col items-stretch gap-3 w-full max-w-2xl mx-auto">
      <div className="flex flex-col gap-3 w-full">
        {rubricValues.map((value) => {
          const isSelected = selected === value;
          return (
            <motion.button
              key={value}
              onClick={() => handleSelect(value)}
              className={`
                relative flex items-start gap-4 text-left
                w-full p-4 rounded-xl border-2 cursor-pointer transition-colors
                ${
                  isSelected
                    ? "border-primary bg-primary/10 ring-2 ring-primary/30"
                    : "border-border bg-card hover:border-primary/50 hover:bg-primary/5"
                }
              `}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              animate={
                isSelected
                  ? { scale: [1, 1.02, 1.0], transition: { duration: 0.25 } }
                  : { scale: 1 }
              }
            >
              <span className="text-2xl font-bold tabular-nums w-8 shrink-0">
                {value}
              </span>
              <span className="flex flex-col">
                <span className="text-sm font-semibold">
                  {Tier2Labels[value]}
                </span>
                <span className="text-xs text-muted-foreground leading-snug">
                  {descriptions[value]}
                </span>
              </span>
            </motion.button>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground/50 mt-2 text-center">
        Press 0–3 to select &middot; Enter to confirm
      </p>
    </div>
  );
}
