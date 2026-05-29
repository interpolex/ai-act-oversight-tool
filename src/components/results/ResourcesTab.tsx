import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type {
  Answer,
  Questionnaire,
  QuestionNode,
} from "@/types/questionnaire";
import type {
  ClusterStatus,
  ComplianceResult,
  GatingPrecondition,
  ItemStatus,
} from "@/types/scoring";
import { Button } from "@/components/ui/button";
import { Plus, Minus } from "lucide-react";

interface Props {
  questionnaire: Questionnaire;
  answers: Record<string, Answer>;
  result: ComplianceResult;
}

type AnyStatus = ItemStatus | ClusterStatus;

const STATUS_STYLE: Record<
  AnyStatus,
  { fill: string; stroke: string; text: string; label: string }
> = {
  pass: {
    fill: "#dcfce7",
    stroke: "#16a34a",
    text: "#14532d",
    label: "Fulfilled",
  },
  fail: {
    fill: "#fee2e2",
    stroke: "#dc2626",
    text: "#7f1d1d",
    label: "Not fulfilled",
  },
  suspended: {
    fill: "#fef3c7",
    stroke: "#d97706",
    text: "#78350f",
    label: "Suspended",
  },
  advisory: {
    fill: "#ede9fe",
    stroke: "#7c3aed",
    text: "#4c1d95",
    label: "Advisory",
  },
  "not-applicable": {
    fill: "#f1f5f9",
    stroke: "#94a3b8",
    text: "#475569",
    label: "N/A",
  },
};

const NODE_W = 260;
const NODE_H = 96;
const Q_NODE_W = 300;
const Q_NODE_H = 88;
const COL_GAP_Y = 16;
const COL_GAP_Y_LG = 24;

const QUE_X = 40;
const PRE_X = QUE_X + Q_NODE_W + 120;
const CLU_X = PRE_X + NODE_W + 120;

const MIN_SCALE = 0.2;
const MAX_SCALE = 3;

export function ResourcesTab({ questionnaire, answers, result }: Props) {
  const questionNodes = useMemo(
    () =>
      Object.values(questionnaire.nodes)
        .filter((n): n is QuestionNode => n.type === "question")
        .sort((a, b) => a.id.localeCompare(b.id)),
    [questionnaire],
  );

  const preconditions = result.gatingPreconditions;
  const clusters = result.clusterVerdicts;

  const quePos = new Map<string, { x: number; y: number }>();
  questionNodes.forEach((q, i) => {
    quePos.set(q.id, {
      x: QUE_X,
      y: 40 + i * (Q_NODE_H + COL_GAP_Y),
    });
  });
  const prePos = new Map<string, { x: number; y: number }>();
  preconditions.forEach((p, i) => {
    prePos.set(p.preconditionId, {
      x: PRE_X,
      y: 40 + i * (NODE_H + COL_GAP_Y_LG),
    });
  });
  const cluPos = new Map<string, { x: number; y: number }>();
  clusters.forEach((c, i) => {
    cluPos.set(c.clusterId, {
      x: CLU_X,
      y: 40 + i * (NODE_H + COL_GAP_Y_LG),
    });
  });

  // Build edge sources: per question node id, what does it inform?
  const preconditionByNodeId = new Map(
    questionnaire.gatingPreconditions.map((g) => [g.nodeId, g.preconditionId]),
  );
  const checkItemClusterByNodeId = new Map(
    questionnaire.checkItems.map((c) => [c.nodeId, c.clusterId]),
  );
  const clusterApplicabilityByNodeId = new Map<string, string>();
  questionnaire.clusters.forEach((c) => {
    if (c.applicability) clusterApplicabilityByNodeId.set(c.applicability.nodeId, c.id);
  });

  const contentW = CLU_X + NODE_W + 40;
  const contentH =
    Math.max(
      questionNodes.length * (Q_NODE_H + COL_GAP_Y),
      preconditions.length * (NODE_H + COL_GAP_Y_LG),
      clusters.length * (NODE_H + COL_GAP_Y_LG),
    ) + 80;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [view, setView] = useState({ tx: 0, ty: 0, scale: 1 });
  const dragRef = useRef<{
    startX: number;
    startY: number;
    tx: number;
    ty: number;
    moved: boolean;
  } | null>(null);

  const fitToContent = () => {
    const el = containerRef.current;
    if (!el) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const scale = Math.min((w - 32) / contentW, (h - 32) / contentH, 1);
    const tx = (w - contentW * scale) / 2;
    const ty = (h - contentH * scale) / 2;
    setView({ tx, ty, scale });
  };

  useLayoutEffect(() => {
    fitToContent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentW, contentH]);

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      setView((v) => {
        const newScale = Math.max(
          MIN_SCALE,
          Math.min(MAX_SCALE, v.scale * factor),
        );
        const wx = (cx - v.tx) / v.scale;
        const wy = (cy - v.ty) / v.scale;
        return {
          tx: cx - wx * newScale,
          ty: cy - wy * newScale,
          scale: newScale,
        };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      tx: view.tx,
      ty: view.ty,
      moved: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.abs(dx) + Math.abs(dy) > 2) d.moved = true;
    setView((v) => ({ ...v, tx: d.tx + dx, ty: d.ty + dy }));
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
  };

  const zoomBy = (factor: number) => {
    const el = containerRef.current;
    if (!el) return;
    const cx = el.clientWidth / 2;
    const cy = el.clientHeight / 2;
    setView((v) => {
      const newScale = Math.max(
        MIN_SCALE,
        Math.min(MAX_SCALE, v.scale * factor),
      );
      const wx = (cx - v.tx) / v.scale;
      const wy = (cy - v.ty) / v.scale;
      return {
        tx: cx - wx * newScale,
        ty: cy - wy * newScale,
        scale: newScale,
      };
    });
  };

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-4 border-b flex items-start justify-between gap-4 flex-wrap">
        <div className="space-y-1 max-w-2xl">
          <h2 className="text-lg font-semibold">Resources</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Each question contributes to a precondition (T1–T4, R1–R6) or to a
            cluster check. Preconditions gate the clusters listed on the right.
            Drag to pan; scroll or use the controls to zoom.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Legend />
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => zoomBy(1 / 1.2)}
              aria-label="Zoom out"
            >
              <Minus />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => zoomBy(1.2)}
              aria-label="Zoom in"
            >
              <Plus />
            </Button>
          </div>
        </div>
      </div>
      <div
        ref={containerRef}
        className="flex-1 relative overflow-hidden bg-muted/30"
      >
        <svg
          ref={svgRef}
          className="w-full h-full cursor-grab active:cursor-grabbing select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          style={{ touchAction: "none" }}
        >
          <defs>
            <pattern
              id="resource-grid"
              x={0}
              y={0}
              width={24 * view.scale}
              height={24 * view.scale}
              patternUnits="userSpaceOnUse"
              patternTransform={`translate(${view.tx % (24 * view.scale)}, ${view.ty % (24 * view.scale)})`}
            >
              <circle cx={0.5} cy={0.5} r={0.5} fill="#cbd5e1" opacity={0.6} />
            </pattern>
          </defs>
          <rect
            x={0}
            y={0}
            width="100%"
            height="100%"
            fill="url(#resource-grid)"
          />
          <g
            transform={`translate(${view.tx} ${view.ty}) scale(${view.scale})`}
          >
            <ColumnHeader x={QUE_X} y={12} w={Q_NODE_W} label="Questions" />
            <ColumnHeader x={PRE_X} y={12} w={NODE_W} label="Preconditions" />
            <ColumnHeader x={CLU_X} y={12} w={NODE_W} label="Clusters" />

            {/* Question → Precondition / Cluster edges */}
            {questionNodes.flatMap((q) => {
              const from = quePos.get(q.id);
              if (!from) return [];
              const qStatus = questionStatus(answers[q.id], q);
              const stroke = STATUS_STYLE[qStatus].stroke;
              const isPositive = qStatus === "pass";
              const edges: React.ReactNode[] = [];

              const preId = preconditionByNodeId.get(q.id);
              if (preId) {
                const to = prePos.get(preId);
                if (to) {
                  edges.push(
                    bezier({
                      key: `q-pre-${q.id}-${preId}`,
                      x1: from.x + Q_NODE_W,
                      y1: from.y + Q_NODE_H / 2,
                      x2: to.x,
                      y2: to.y + NODE_H / 2,
                      stroke,
                      dashed: !isPositive,
                    }),
                  );
                }
              }

              const ciClusterId = checkItemClusterByNodeId.get(q.id);
              if (ciClusterId) {
                const to = cluPos.get(ciClusterId);
                if (to) {
                  edges.push(
                    bezier({
                      key: `q-ci-${q.id}-${ciClusterId}`,
                      x1: from.x + Q_NODE_W,
                      y1: from.y + Q_NODE_H / 2,
                      x2: to.x,
                      y2: to.y + NODE_H / 2,
                      stroke,
                      dashed: !isPositive,
                    }),
                  );
                }
              }

              const appClusterId = clusterApplicabilityByNodeId.get(q.id);
              if (appClusterId) {
                const to = cluPos.get(appClusterId);
                if (to) {
                  edges.push(
                    bezier({
                      key: `q-app-${q.id}-${appClusterId}`,
                      x1: from.x + Q_NODE_W,
                      y1: from.y + Q_NODE_H / 2,
                      x2: to.x,
                      y2: to.y + NODE_H / 2,
                      stroke,
                      dashed: true,
                    }),
                  );
                }
              }
              return edges;
            })}

            {/* Precondition → Cluster edges */}
            {preconditions.flatMap((p) => {
              const from = prePos.get(p.preconditionId);
              if (!from) return [];
              const stroke = STATUS_STYLE[p.status].stroke;
              const isPositive = p.status === "pass";
              return p.affectsClusters
                .map((cid) => {
                  const to = cluPos.get(cid);
                  if (!to) return null;
                  return bezier({
                    key: `pre-clu-${p.preconditionId}-${cid}`,
                    x1: from.x + NODE_W,
                    y1: from.y + NODE_H / 2,
                    x2: to.x,
                    y2: to.y + NODE_H / 2,
                    stroke,
                    dashed: !isPositive,
                  });
                })
                .filter(Boolean);
            })}

            {/* Question nodes */}
            {questionNodes.map((q) => {
              const p = quePos.get(q.id)!;
              const status = questionStatus(answers[q.id], q);
              const s = STATUS_STYLE[status];
              return (
                <DiagramNode
                  key={q.id}
                  x={p.x}
                  y={p.y}
                  w={Q_NODE_W}
                  h={Q_NODE_H}
                  id={q.id}
                  meta={q.articleRef ?? ""}
                  title={q.text}
                  fill={s.fill}
                  stroke={s.stroke}
                  textColor={s.text}
                  statusLabel={answerLabel(answers[q.id], q)}
                />
              );
            })}

            {/* Precondition nodes */}
            {preconditions.map((p) => {
              const pos = prePos.get(p.preconditionId)!;
              return (
                <PreconditionNode
                  key={p.preconditionId}
                  x={pos.x}
                  y={pos.y}
                  precondition={p}
                />
              );
            })}

            {/* Cluster nodes */}
            {clusters.map((c) => {
              const pos = cluPos.get(c.clusterId)!;
              const s = STATUS_STYLE[c.status];
              return (
                <DiagramNode
                  key={c.clusterId}
                  x={pos.x}
                  y={pos.y}
                  w={NODE_W}
                  h={NODE_H}
                  id={c.clusterId.replace(/^cluster-/, "").toUpperCase()}
                  meta={c.articleRef}
                  title={c.label}
                  fill={s.fill}
                  stroke={s.stroke}
                  textColor={s.text}
                  statusLabel={s.label}
                />
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
}

function PreconditionNode({
  x,
  y,
  precondition,
}: {
  x: number;
  y: number;
  precondition: GatingPrecondition;
}) {
  const s = STATUS_STYLE[precondition.status];
  return (
    <DiagramNode
      x={x}
      y={y}
      w={NODE_W}
      h={NODE_H}
      id={precondition.preconditionId}
      meta={precondition.articleRef}
      title={precondition.label}
      fill={s.fill}
      stroke={s.stroke}
      textColor={s.text}
      statusLabel={s.label}
    />
  );
}

interface DiagramNodeProps {
  x: number;
  y: number;
  w: number;
  h: number;
  id: string;
  meta: string;
  title: string;
  fill: string;
  stroke: string;
  textColor: string;
  statusLabel: string;
}

function DiagramNode({
  x,
  y,
  w,
  h,
  id,
  meta,
  title,
  fill,
  stroke,
  textColor,
  statusLabel,
}: DiagramNodeProps) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        width={w}
        height={h}
        rx={10}
        ry={10}
        fill={fill}
        stroke={stroke}
        strokeWidth={1.5}
      />
      <text
        x={14}
        y={20}
        fontSize={12}
        fontWeight={700}
        fill={textColor}
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        {id}
      </text>
      {meta && (
        <text
          x={w - 12}
          y={20}
          fontSize={10}
          textAnchor="end"
          fill={textColor}
          opacity={0.7}
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          {meta}
        </text>
      )}
      <foreignObject x={12} y={26} width={w - 24} height={h - 48}>
        <div
          style={{
            fontSize: 11,
            lineHeight: "14px",
            color: "#1e293b",
            fontFamily: "ui-sans-serif, system-ui, sans-serif",
            overflow: "hidden",
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: 3,
          }}
        >
          {title}
        </div>
      </foreignObject>
      <text
        x={w - 12}
        y={h - 10}
        fontSize={10}
        textAnchor="end"
        fontWeight={600}
        fill={stroke}
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        {statusLabel}
      </text>
    </g>
  );
}

function ColumnHeader({
  x,
  y,
  w,
  label,
}: {
  x: number;
  y: number;
  w: number;
  label: string;
}) {
  return (
    <text
      x={x + w / 2}
      y={y}
      fontSize={11}
      fontWeight={600}
      textAnchor="middle"
      fill="#64748b"
      fontFamily="ui-sans-serif, system-ui, sans-serif"
      style={{ textTransform: "uppercase", letterSpacing: "0.06em" }}
    >
      {label}
    </text>
  );
}

function Legend() {
  const items: { label: string; status: AnyStatus }[] = [
    { label: "Fulfilled", status: "pass" },
    { label: "Not fulfilled", status: "fail" },
    { label: "Suspended", status: "suspended" },
    { label: "N/A", status: "not-applicable" },
  ];
  return (
    <div className="flex items-center gap-3 flex-wrap">
      {items.map((it) => (
        <div key={it.label} className="flex items-center gap-1.5">
          <span
            className="w-3 h-3 rounded-sm border"
            style={{
              backgroundColor: STATUS_STYLE[it.status].fill,
              borderColor: STATUS_STYLE[it.status].stroke,
            }}
          />
          <span className="text-[11px] text-muted-foreground">{it.label}</span>
        </div>
      ))}
    </div>
  );
}

function bezier({
  key,
  x1,
  y1,
  x2,
  y2,
  stroke,
  dashed,
}: {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  stroke: string;
  dashed: boolean;
}) {
  const dx = Math.max(40, (x2 - x1) * 0.5);
  const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
  return (
    <path
      key={key}
      d={d}
      fill="none"
      stroke={stroke}
      strokeOpacity={0.55}
      strokeWidth={1.4}
      strokeDasharray={dashed ? "4 3" : undefined}
    />
  );
}

function questionStatus(answer: Answer | undefined, q: QuestionNode): AnyStatus {
  if (!answer) return "not-applicable";
  if (q.inputType === "yes-no") {
    return String(answer.value).toLowerCase() === "yes" ? "pass" : "fail";
  }
  if (q.inputType === "rubric") {
    const n = Number(answer.value);
    if (n >= 2) return "pass";
    if (n === 1) return "suspended";
    return "fail";
  }
  return "pass";
}

function answerLabel(answer: Answer | undefined, q: QuestionNode): string {
  if (!answer) return "Unanswered";
  if (q.inputType === "yes-no") {
    return String(answer.value).toLowerCase() === "yes" ? "Yes" : "No";
  }
  if (q.inputType === "rubric") {
    const labels: Record<number, string> = {
      0: "Inadequate",
      1: "Partial",
      2: "Substantial",
      3: "Comprehensive",
    };
    const n = Number(answer.value);
    return labels[n] ?? String(answer.value);
  }
  return String(answer.value);
}
