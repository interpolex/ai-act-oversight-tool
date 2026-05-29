import type { Questionnaire, Answer } from "@/types/questionnaire";
import type { ComplianceResult } from "@/types/scoring";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { GlobalScoreCard } from "./GlobalScoreCard";
import { ComplianceBadge } from "./ComplianceBadge";
import { ClusterScoreCard } from "./ClusterScoreCard";
import { TraceabilityPanel } from "./TraceabilityPanel";
import { AdvisoryList } from "./AdvisoryList";

interface ResultsViewProps {
  questionnaire: Questionnaire;
  answers: Record<string, Answer>;
  result: ComplianceResult;
}

export function ResultsView({
  questionnaire,
  answers,
  result,
}: ResultsViewProps) {
  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">
            Article 14 Compliance Assessment Results
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {new Date(result.timestamp).toLocaleDateString("en-GB", {
              year: "numeric",
              month: "long",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </CardHeader>
        <CardContent className="flex justify-center">
          <ComplianceBadge result={result} />
        </CardContent>
      </Card>

      <GlobalScoreCard result={result} />

      <div>
        <h2 className="text-base font-semibold mb-3">Cluster Verdicts</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {result.clusterVerdicts.map((cluster) => (
            <ClusterScoreCard key={cluster.clusterId} cluster={cluster} />
          ))}
        </div>
      </div>

      <Separator />

      <AdvisoryList advisories={result.advisories} />

      <Separator />

      <TraceabilityPanel
        questionnaire={questionnaire}
        answers={answers}
        result={result}
      />
    </div>
  );
}
