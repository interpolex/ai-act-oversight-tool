import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

interface Props {
  onBack?: () => void;
  children?: ReactNode;
}

export function Header({ onBack, children }: Props) {
  return (
    <header className="shrink-0 relative flex items-center justify-center border-b px-6 py-3">
      {onBack && (
        <button
          onClick={onBack}
          className="absolute left-4 p-2 rounded-lg text-muted-foreground/50 hover:text-foreground hover:bg-muted/50 transition-all"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      )}

      <img src="/explorai-logo.png" alt="ExplorAI" className="h-12 w-auto" />

      {children}
    </header>
  );
}
