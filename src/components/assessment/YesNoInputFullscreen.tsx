import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useKeyboardNav } from "@/hooks/use-keyboard-nav";

interface Props {
  onSubmit: (value: string) => void;
  onBack: () => void;
}

export function YesNoInputFullscreen({ onSubmit, onBack }: Props) {
  const [selected, setSelected] = useState<"yes" | "no" | null>(null);

  const handleSelect = useCallback(
    (value: "yes" | "no") => {
      setSelected(value);
      // Submit immediately for binary choices
      setTimeout(() => onSubmit(value), 250);
    },
    [onSubmit],
  );

  useKeyboardNav({
    onYesNo: handleSelect,
    onConfirm: () => {
      if (selected) onSubmit(selected);
    },
    onBack,
  });

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex gap-4 w-full max-w-md">
        {(["yes", "no"] as const).map((value) => {
          const isSelected = selected === value;
          return (
            <motion.button
              key={value}
              onClick={() => handleSelect(value)}
              className={`
                flex-1 flex items-center justify-center
                h-20 rounded-xl border-2 text-lg font-medium cursor-pointer transition-colors
                ${
                  isSelected
                    ? "border-primary bg-primary/10 ring-2 ring-primary/30"
                    : "border-border bg-card hover:border-primary/50 hover:bg-primary/5"
                }
              `}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              animate={
                isSelected
                  ? { scale: [1, 1.06, 1.02], transition: { duration: 0.25 } }
                  : { scale: 1 }
              }
            >
              {value === "yes" ? "Yes" : "No"}
            </motion.button>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground/50 mt-2">
        Press Y or N to select
      </p>
    </div>
  );
}
