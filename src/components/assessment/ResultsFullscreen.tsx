import { useState } from "react";
import { motion } from "framer-motion";
import type { Questionnaire, Answer } from "@/types/questionnaire";
import type { ComplianceResult } from "@/types/scoring";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useTabsNav } from "@/hooks/use-tabs-nav";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { downloadAnswerExport } from "@/lib/export-answers";
import { ClusterScoreCard } from "@/components/results/ClusterScoreCard";
import { TraceabilityPanel } from "@/components/results/TraceabilityPanel";
import { ComplianceBadge } from "@/components/results/ComplianceBadge";
import { GlobalScoreCard } from "@/components/results/GlobalScoreCard";
import { AdvisoryList } from "@/components/results/AdvisoryList";
import { SoftgoalsTab } from "@/components/results/SoftgoalsTab";
import { ResourcesTab } from "@/components/results/ResourcesTab";

const TAB_ORDER = [
  "overview",
  "clusters",
  "resources",
  "advisories",
  "softgoals",
  "traceability",
];

interface Props {
  questionnaire: Questionnaire;
  answers: Record<string, Answer>;
  result: ComplianceResult;
  onReset: () => void;
}

export function ResultsFullscreen({
  questionnaire,
  answers,
  result,
  onReset,
}: Props) {
  return (
    <motion.div
      className="h-full flex flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <Tabs
        defaultValue="overview"
        tabOrder={TAB_ORDER}
        className="flex-1 flex flex-col h-full"
      >
        <div className="relative px-6 pt-6 pb-2">
          <div className="flex justify-center">
            <TabsList className="w-full max-w-xl">
              <TabsTrigger value="overview" className="flex-1">
                Overview
              </TabsTrigger>
              <TabsTrigger value="clusters" className="flex-1">
                Clusters
              </TabsTrigger>
              <TabsTrigger value="resources" className="flex-1">
                Resources
              </TabsTrigger>
              <TabsTrigger value="advisories" className="flex-1">
                Advisories
              </TabsTrigger>
              <TabsTrigger value="softgoals" className="flex-1">
                Softgoals
              </TabsTrigger>
              <TabsTrigger value="traceability" className="flex-1">
                Traceability
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="absolute top-6 right-6 flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadAnswerExport(questionnaire, answers)}
            >
              <Download />
              Export
            </Button>
            <Button variant="outline" size="sm" onClick={onReset}>
              Start Over
            </Button>
          </div>
        </div>

        <div className="flex-1 relative overflow-hidden">
          <TapZones />

          <TabsContent value="overview" className="h-full overflow-y-auto">
            <OverviewTab result={result} />
          </TabsContent>

          <TabsContent value="clusters" className="h-full overflow-y-auto">
            <ClustersTab result={result} />
          </TabsContent>

          <TabsContent value="resources" className="h-full">
            <ResourcesTab
              questionnaire={questionnaire}
              answers={answers}
              result={result}
            />
          </TabsContent>

          <TabsContent value="advisories" className="h-full overflow-y-auto">
            <AdvisoriesTab result={result} />
          </TabsContent>

          <TabsContent value="softgoals" className="h-full overflow-y-auto">
            <SoftgoalsTab questionnaire={questionnaire} result={result} />
          </TabsContent>

          <TabsContent value="traceability" className="h-full overflow-y-auto">
            <TraceabilityTab
              questionnaire={questionnaire}
              answers={answers}
              result={result}
            />
          </TabsContent>
        </div>
      </Tabs>
    </motion.div>
  );
}

function TapZones() {
  const { goPrev, goNext, hasPrev, hasNext } = useTabsNav();

  return (
    <>
      {hasPrev && (
        <button
          onClick={goPrev}
          className="absolute left-0 top-0 bottom-0 w-12 z-10 flex items-center justify-center text-muted-foreground/30 hover:text-muted-foreground/60 transition-colors"
          aria-label="Previous tab"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      )}
      {hasNext && (
        <button
          onClick={goNext}
          className="absolute right-0 top-0 bottom-0 w-12 z-10 flex items-center justify-center text-muted-foreground/30 hover:text-muted-foreground/60 transition-colors"
          aria-label="Next tab"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      )}
    </>
  );
}

function OverviewTab({ result }: { result: ComplianceResult }) {
  return (
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <ComplianceBadge result={result} />
        <p className="text-xs text-muted-foreground">
          {new Date(result.timestamp).toLocaleDateString("en-GB", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>

      <GlobalScoreCard result={result} />
    </div>
  );
}

function ClustersTab({ result }: { result: ComplianceResult }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="max-w-3xl mx-auto px-6 py-6">
      <h2 className="text-lg font-semibold mb-6">Cluster Verdicts</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {result.clusterVerdicts.map((cluster, i) => {
          const isExpanded = expandedId === cluster.clusterId;
          return (
            <motion.div
              key={cluster.clusterId}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className={isExpanded ? "md:col-span-2 w-full" : ""}
            >
              <ClusterScoreCard
                cluster={cluster}
                expanded={isExpanded}
                onToggleExpand={() =>
                  setExpandedId(isExpanded ? null : cluster.clusterId)
                }
              />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function AdvisoriesTab({ result }: { result: ComplianceResult }) {
  const clusterAdvisories = result.clusterVerdicts.flatMap((c) => c.advisories);
  const allAdvisories = [...result.advisories, ...clusterAdvisories];

  // Deduplicate by sourceId.
  const seen = new Set<string>();
  const unique = allAdvisories.filter((a) => {
    if (seen.has(a.sourceId)) return false;
    seen.add(a.sourceId);
    return true;
  });

  return (
    <div className="max-w-3xl mx-auto px-6 py-6">
      <AdvisoryList advisories={unique} title="Advisory Flags" />
    </div>
  );
}

function TraceabilityTab({
  questionnaire,
  answers,
  result,
}: {
  questionnaire: Questionnaire;
  answers: Record<string, Answer>;
  result: ComplianceResult;
}) {
  return (
    <div className="max-w-3xl mx-auto px-6 py-6">
      <TraceabilityPanel
        questionnaire={questionnaire}
        answers={answers}
        result={result}
      />
    </div>
  );
}
