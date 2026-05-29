import { useEffect } from "react";

interface KeyboardNavOptions {
  /** Called when Enter or Space is pressed */
  onConfirm?: () => void;
  /** Called when Backspace or Alt+Left is pressed */
  onBack?: () => void;
  /** Called with 0-4 when a number key is pressed */
  onScale?: (value: number) => void;
  /** Called with "yes" or "no" */
  onYesNo?: (value: "yes" | "no") => void;
  /** Whether keyboard nav is active */
  enabled?: boolean;
}

export function useKeyboardNav({
  onConfirm,
  onBack,
  onScale,
  onYesNo,
  enabled = true,
}: KeyboardNavOptions) {
  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(e: KeyboardEvent) {
      // Ignore if user is typing in an input/textarea
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      switch (e.key) {
        case "Enter":
        case " ":
          e.preventDefault();
          onConfirm?.();
          break;

        case "Backspace":
          e.preventDefault();
          onBack?.();
          break;

        case "ArrowLeft":
          if (e.altKey) {
            e.preventDefault();
            onBack?.();
          }
          break;

        case "0":
        case "1":
        case "2":
        case "3":
        case "4":
          onScale?.(Number(e.key));
          break;

        case "y":
        case "Y":
          onYesNo?.("yes");
          break;

        case "n":
        case "N":
          onYesNo?.("no");
          break;
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, onConfirm, onBack, onScale, onYesNo]);
}
