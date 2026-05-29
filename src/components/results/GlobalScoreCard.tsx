import type { ComplianceResult } from "@/types/scoring";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface GlobalScoreCardProps {
  result: ComplianceResult;
}

export function GlobalScoreCard({ result }: GlobalScoreCardProps) {
  const passing = result.clusterVerdicts.filter(
    (c) => c.status === "pass",
  ).length;
  const failing = result.clusterVerdicts.filter(
    (c) => c.status === "fail",
  ).length;
  const suspended = result.clusterVerdicts.filter(
    (c) => c.status === "suspended",
  ).length;
  const notApplicable = result.clusterVerdicts.filter(
    (c) => c.status === "not-applicable",
  ).length;

  const blockingPreconditions = result.gatingPreconditions.filter(
    (p) => p.status !== "pass",
  );

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Verdict Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-green-300 text-green-600">
            {passing} pass
          </Badge>
          {failing > 0 && (
            <Badge variant="outline" className="border-red-300 text-red-600">
              {failing} fail
            </Badge>
          )}
          {suspended > 0 && (
            <Badge variant="outline" className="border-amber-300 text-amber-600">
              {suspended} suspended
            </Badge>
          )}
          {notApplicable > 0 && (
            <Badge variant="outline" className="text-muted-foreground">
              {notApplicable} N/A
            </Badge>
          )}
        </div>

        {blockingPreconditions.length > 0 && (
          <div className="space-y-1 pt-2 border-t border-muted">
            <p className="text-xs font-semibold text-amber-600">
              Blocking preconditions
            </p>
            <ul className="text-xs text-muted-foreground space-y-0.5">
              {blockingPreconditions.map((p) => (
                <li key={p.preconditionId}>
                  <span className="font-medium">{p.preconditionId}</span>{" "}
                  &mdash; {p.label}
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-xs text-muted-foreground pt-2 border-t border-muted">
          A cluster passes only if every scored item passes its tier threshold.
          Tier&nbsp;1 items pass at +100; Tier&nbsp;2 items pass above +50.
        </p>
      </CardContent>
    </Card>
  );
}
