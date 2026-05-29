import type { Questionnaire, Answer } from "@/types/questionnaire";
import type {
  ComplianceResult,
  ContributionType,
  ItemVerdict,
} from "@/types/scoring";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { getElementContributions } from "@/lib/softgoal-trace";

interface TraceabilityPanelProps {
  questionnaire: Questionnaire;
  answers: Record<string, Answer>;
  result: ComplianceResult;
}

const STATUS_STYLE: Record<ItemVerdict["status"], string> = {
  pass: "border-green-300 text-green-600",
  fail: "border-red-300 text-red-600",
  suspended: "border-amber-300 text-amber-600",
  advisory: "border-violet-300 text-violet-600",
  "not-applicable": "border-muted text-muted-foreground",
};

const CONTRIBUTION_STYLE: Record<ContributionType, string> = {
  Make: "border-emerald-300 text-emerald-600",
  Help: "border-emerald-300 text-emerald-600",
  "Some+": "border-emerald-200 text-emerald-500",
  Hurt: "border-red-300 text-red-600",
};

export function TraceabilityPanel({
  questionnaire,
  answers,
  result,
}: TraceabilityPanelProps) {
  const checkItemByElement = new Map(
    questionnaire.checkItems.map((c) => [c.elementId, c]),
  );

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold">
        Traceability: Items to Article 14 Clauses
      </h3>
      <Accordion>
        {result.clusterVerdicts.map((cluster) => (
          <AccordionItem key={cluster.clusterId} value={cluster.clusterId}>
            <AccordionTrigger className="text-sm">
              <div className="flex items-center gap-2 flex-wrap">
                <span>{cluster.label}</span>
                <Badge variant="outline" className="text-xs">
                  {cluster.articleRef}
                </Badge>
                <Badge
                  variant="outline"
                  className={cn("text-[10px]", STATUS_STYLE[cluster.status])}
                >
                  {cluster.status === "not-applicable" ? "n/a" : cluster.status}
                </Badge>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-3 pl-2">
                {cluster.items.map((item) => {
                  const def = checkItemByElement.get(item.elementId);
                  const node = def
                    ? questionnaire.nodes[def.nodeId]
                    : undefined;
                  const answer = def ? answers[def.nodeId] : undefined;
                  const contributions = getElementContributions(
                    item.elementId,
                    questionnaire,
                  );
                  return (
                    <div key={item.elementId} className="space-y-1">
                      <div className="flex justify-between items-baseline gap-2 flex-wrap">
                        <span className="text-xs font-medium">
                          {item.elementId}: {item.label}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px]",
                            STATUS_STYLE[item.status],
                          )}
                        >
                          T{item.tier} &middot;{" "}
                          {item.status === "advisory"
                            ? "advisory"
                            : item.status === "not-applicable"
                              ? "n/a"
                              : item.status}
                        </Badge>
                      </div>
                      {node && (
                        <p className="text-xs text-muted-foreground pl-2 leading-relaxed">
                          {node.text}
                        </p>
                      )}
                      <p className="text-[11px] text-muted-foreground/80 pl-2">
                        Answer:{" "}
                        {answer
                          ? formatAnswer(answer.value, item.tier)
                          : "Not answered"}
                      </p>
                      {contributions.length > 0 && (
                        <div className="flex gap-1 flex-wrap pl-2 pt-0.5">
                          {contributions.map((c) => (
                            <Badge
                              key={c.softgoalId}
                              variant="outline"
                              className={cn(
                                "text-[10px]",
                                CONTRIBUTION_STYLE[c.type],
                              )}
                              title={c.softgoalLabel}
                            >
                              {c.type} &rarr; {c.softgoalId}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}

function formatAnswer(value: string | number, tier: number): string {
  if (tier === 2) {
    const labels: Record<number, string> = {
      0: "Inadequate",
      1: "Partial",
      2: "Substantial",
      3: "Comprehensive",
    };
    const n = Number(value);
    return labels[n] ? `${n} — ${labels[n]}` : String(value);
  }
  if (tier === 1) {
    const v = String(value).toLowerCase();
    return v === "yes" ? "Yes" : v === "no" ? "No" : String(value);
  }
  return String(value);
}
