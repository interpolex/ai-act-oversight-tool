import type { ComplianceResult } from "@/types/scoring";
import { Badge } from "@/components/ui/badge";

interface ComplianceBadgeProps {
  result: ComplianceResult;
}

export function ComplianceBadge({ result }: ComplianceBadgeProps) {
  if (result.status === "provisional-pass") {
    return (
      <Badge className="bg-green-600 hover:bg-green-700 text-white text-sm px-4 py-1.5">
        Provisional Pass
      </Badge>
    );
  }

  if (result.status === "suspended") {
    return (
      <Badge className="bg-amber-500 hover:bg-amber-600 text-white text-sm px-4 py-1.5">
        Suspended
      </Badge>
    );
  }

  return (
    <Badge variant="destructive" className="text-sm px-4 py-1.5">
      Fail
    </Badge>
  );
}
