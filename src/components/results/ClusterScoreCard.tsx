import type { ClusterVerdict, ItemVerdict } from "@/types/scoring";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ClusterScoreCardProps {
  cluster: ClusterVerdict;
  expanded?: boolean;
  onToggleExpand?: () => void;
}

const STATUS_STYLE: Record<
  ClusterVerdict["status"],
  { label: string; className: string }
> = {
  pass: { label: "Pass", className: "bg-green-600 text-white hover:bg-green-700" },
  fail: { label: "Fail", className: "bg-red-600 text-white hover:bg-red-700" },
  suspended: {
    label: "Suspended",
    className: "bg-amber-500 text-white hover:bg-amber-600",
  },
  "not-applicable": {
    label: "N/A",
    className: "bg-muted text-muted-foreground",
  },
};

export function ClusterScoreCard({
  cluster,
  expanded = false,
  onToggleExpand,
}: ClusterScoreCardProps) {
  const style = STATUS_STYLE[cluster.status];

  return (
    <Card className={cn("h-full", expanded ? "" : "min-h-[10rem]")}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-sm font-medium">{cluster.label}</CardTitle>
          <Badge variant="outline" className="text-xs whitespace-nowrap">
            {cluster.articleRef}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Badge className={cn("text-xs px-3 py-1", style.className)}>
            {style.label}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {cluster.decomposition === "OR" ? "OR" : "AND"} across{" "}
            {cluster.items.filter((i) => i.status !== "advisory").length} item
            {cluster.items.filter((i) => i.status !== "advisory").length === 1
              ? ""
              : "s"}
          </span>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed">
          {cluster.rationale}
        </p>

        {cluster.items.length > 0 && onToggleExpand && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleExpand}
            className="text-xs px-0 h-auto py-1 text-muted-foreground hover:text-foreground"
          >
            {expanded ? "Hide items" : "Show items"}
          </Button>
        )}

        {expanded && <ItemList items={cluster.items} />}

        {expanded && cluster.advisories.length > 0 && (
          <div className="space-y-1 pt-2 border-t border-muted">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Advisories
            </p>
            <ul className="text-xs text-muted-foreground space-y-1">
              {cluster.advisories.map((a, i) => (
                <li key={`${a.sourceId}-${i}`}>
                  <span className="font-medium">{a.sourceId}</span> &mdash;{" "}
                  {a.message}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ItemList({ items }: { items: ItemVerdict[] }) {
  return (
    <div className="space-y-2 pt-2">
      {items.map((item) => (
        <ItemRow key={item.elementId} item={item} />
      ))}
    </div>
  );
}

function ItemRow({ item }: { item: ItemVerdict }) {
  const statusStyle: Record<ItemVerdict["status"], string> = {
    pass: "border-green-300 text-green-600",
    fail: "border-red-300 text-red-600",
    suspended: "border-amber-300 text-amber-600",
    advisory: "border-violet-300 text-violet-600",
    "not-applicable": "border-muted text-muted-foreground",
  };

  return (
    <div className="space-y-1 pl-3 border-l-2 border-muted">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-semibold">{item.elementId}</span>
        <Badge variant="outline" className="text-[10px] px-1.5 py-0">
          T{item.tier}
        </Badge>
        <Badge
          variant="outline"
          className={cn("text-[10px] px-1.5 py-0", statusStyle[item.status])}
        >
          {item.status === "advisory"
            ? "advisory"
            : item.status === "not-applicable"
              ? "n/a"
              : item.status}
        </Badge>
        {item.score !== null && (
          <span className="text-[10px] text-muted-foreground tabular-nums">
            score {item.score >= 0 ? `+${item.score}` : item.score}
          </span>
        )}
      </div>
      <p className="text-xs text-muted-foreground leading-snug">{item.label}</p>
      <p className="text-[11px] text-muted-foreground/80 leading-snug">
        {item.rationale}
      </p>
      {item.blockingPreconditions && item.blockingPreconditions.length > 0 && (
        <p className="text-[11px] text-amber-600">
          Missing precondition{item.blockingPreconditions.length === 1 ? "" : "s"}
          : {item.blockingPreconditions.join(", ")}
        </p>
      )}
    </div>
  );
}
