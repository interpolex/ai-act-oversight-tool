import type { AdvisoryFlag } from "@/types/scoring";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface Props {
  advisories: AdvisoryFlag[];
  title?: string;
}

const KIND_STYLE: Record<AdvisoryFlag["kind"], string> = {
  behavioural: "border-violet-300 text-violet-600",
  softgoal: "border-blue-300 text-blue-600",
  scope: "border-slate-300 text-slate-600",
  proportionality: "border-amber-300 text-amber-600",
};

export function AdvisoryList({
  advisories,
  title = "Advisory Flags",
}: Props) {
  if (advisories.length === 0) return null;
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="text-xs text-muted-foreground">
        Tier 3 items, softgoal warnings, and scope notes are surfaced here.
        They are reported alongside the verdict but do not affect it.
      </p>
      <ul className="space-y-3">
        {advisories.map((a, i) => (
          <li
            key={`${a.sourceId}-${i}`}
            className="space-y-1 pl-3 border-l-2 border-muted"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold">{a.sourceId}</span>
              <Badge
                variant="outline"
                className={cn("text-[10px] px-1.5 py-0", KIND_STYLE[a.kind])}
              >
                {a.kind}
              </Badge>
              <span className="text-[11px] text-muted-foreground">
                {a.articleRef}
              </span>
            </div>
            <p className="text-xs font-medium">{a.label}</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {a.message}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
