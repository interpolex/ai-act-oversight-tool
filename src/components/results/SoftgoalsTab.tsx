import type { Questionnaire } from "@/types/questionnaire";
import type { ComplianceResult, ContributionType } from "@/types/scoring";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  buildSoftgoalTrace,
  type ElementStatus,
  type SoftgoalContributor,
} from "@/lib/softgoal-trace";

interface Props {
  questionnaire: Questionnaire;
  result: ComplianceResult;
}

const CONTRIBUTION_STYLE: Record<ContributionType, string> = {
  Make: "border-emerald-300 text-emerald-600",
  Help: "border-emerald-300 text-emerald-600",
  "Some+": "border-emerald-200 text-emerald-500",
  Hurt: "border-red-300 text-red-600",
};

const STATUS_STYLE: Record<ElementStatus, { label: string; className: string }> =
  {
    pass: { label: "true", className: "border-green-300 text-green-600" },
    fail: { label: "false", className: "border-red-300 text-red-600" },
    suspended: {
      label: "suspended",
      className: "border-amber-300 text-amber-600",
    },
    advisory: {
      label: "advisory",
      className: "border-violet-300 text-violet-600",
    },
    "not-applicable": {
      label: "n/a",
      className: "border-muted text-muted-foreground",
    },
    unknown: {
      label: "unknown",
      className: "border-muted text-muted-foreground",
    },
  };

const KIND_LABEL: Record<SoftgoalContributor["elementKind"], string> = {
  goal: "Goal",
  task: "Task",
  resource: "Resource",
};

export function SoftgoalsTab({ questionnaire, result }: Props) {
  const trace = buildSoftgoalTrace(questionnaire, result);

  if (trace.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-6">
        <p className="text-sm text-muted-foreground">
          No softgoals defined for this questionnaire.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-6 space-y-4">
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Softgoals</h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Each softgoal lists the goals, tasks, and resources that contribute to
          it, with the contribution type and current truth state. Softgoals are
          not aggregated and do not affect the compliance verdict — they exist
          for traceability only.
        </p>
      </div>

      {trace.map((sg) => (
        <Card key={sg.id}>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="space-y-1">
                <CardTitle className="text-sm font-medium">
                  <span className="font-semibold">{sg.id}</span> &middot; {sg.label}
                </CardTitle>
                {sg.note && (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {sg.note}
                  </p>
                )}
              </div>
              <div className="flex gap-1.5 flex-wrap">
                <Badge variant="outline" className="text-[10px]">
                  {sg.articleRef}
                </Badge>
                <Badge variant="outline" className="text-[10px]">
                  {sg.category.toLowerCase()}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {sg.contributors.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No contributors declared.
              </p>
            ) : (
              <ul className="space-y-2">
                {sg.contributors.map((c) => {
                  const status = STATUS_STYLE[c.status];
                  return (
                    <li
                      key={c.elementId}
                      className="flex items-baseline gap-2 flex-wrap pl-3 border-l-2 border-muted"
                    >
                      <span className="text-xs font-semibold tabular-nums">
                        {c.elementId}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {KIND_LABEL[c.elementKind]}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px]",
                          CONTRIBUTION_STYLE[c.type],
                        )}
                      >
                        {c.type}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={cn("text-[10px]", status.className)}
                      >
                        {status.label}
                      </Badge>
                      <span className="text-xs text-muted-foreground leading-snug flex-1 min-w-[12rem]">
                        {c.elementLabel}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
