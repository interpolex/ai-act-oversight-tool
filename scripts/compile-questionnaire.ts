#!/usr/bin/env tsx

/**
 * Compiles questionnaire sources (.md + config.yaml) into a single JSON payload.
 *
 * Source:  questionnaire/
 *   config.yaml                – meta, clusters, gating preconditions, check items, goal tree, softgoals
 *   nodes/*.md                 – node definitions grouped by section
 *
 * Output:  public/questionnaires/article14.json
 *
 * Markdown format per node:
 *
 *   ## node-id
 *
 *   ```yaml props
 *   type: question
 *   inputType: rubric
 *   ...
 *   ```
 *
 *   Question body text here.
 *
 *   > Help text in a blockquote (becomes helpText).
 *
 * Usage:   npx tsx scripts/compile-questionnaire.ts
 */

import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import type {
  Questionnaire,
  QuestionNode,
  Cluster,
  GoalNode,
  SoftgoalDefinition,
  CheckItemDefinition,
  GatingPreconditionDefinition,
  ResourceDefinition,
} from "../src/types/questionnaire";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "questionnaire");
const OUT = path.join(ROOT, "public", "questionnaires", "article14.json");

// ── Types for raw parsed data ────────────────────────────────────────────────

/** Gating precondition as authored — affectsClusters is derived, not authored. */
type RawGatingPrecondition = Omit<GatingPreconditionDefinition, "affectsClusters">;

interface RawConfig {
  id: string;
  title: string;
  description: string;
  version: string;
  entryNodeId: string;
  clusters: Cluster[];
  gatingPreconditions: RawGatingPrecondition[];
  checkItems: CheckItemDefinition[];
  resources?: ResourceDefinition[];
  goalTree: Record<string, GoalNode>;
  softgoals?: SoftgoalDefinition[];
}

/**
 * Derive each precondition's affectsClusters from the transitive
 * requiresPreconditions graph: a cluster is affected by precondition P when it
 * holds a check item that requires P, directly or via another precondition that
 * (transitively) requires P. This keeps the diagram in lock-step with scoring.
 */
function deriveAffectsClusters(
  preconditions: RawGatingPrecondition[],
  checkItems: CheckItemDefinition[],
): GatingPreconditionDefinition[] {
  const preReq = new Map(
    preconditions.map((p) => [p.preconditionId, p.requiresPreconditions ?? []]),
  );

  // Expand a set of precondition ids through precondition→precondition edges.
  const expand = (ids: string[]): Set<string> => {
    const seen = new Set<string>();
    const stack = [...ids];
    while (stack.length > 0) {
      const id = stack.pop()!;
      if (seen.has(id)) continue;
      seen.add(id);
      for (const dep of preReq.get(id) ?? []) stack.push(dep);
    }
    return seen;
  };

  const clustersByPre = new Map<string, Set<string>>();
  for (const p of preconditions) clustersByPre.set(p.preconditionId, new Set());
  for (const item of checkItems) {
    for (const pid of expand(item.requiresPreconditions ?? [])) {
      clustersByPre.get(pid)?.add(item.clusterId);
    }
  }

  return preconditions.map((p) => ({
    ...p,
    affectsClusters: [...(clustersByPre.get(p.preconditionId) ?? [])].sort(),
  }));
}

// ── Markdown parser ──────────────────────────────────────────────────────────

function parseMarkdownNodes(content: string, fileName: string): QuestionNode[] {
  const nodes: QuestionNode[] = [];

  const sections = content.split(/^## /m).slice(1);

  for (const section of sections) {
    const lines = section.split("\n");
    const id = lines[0].trim();
    if (!id) {
      console.error(`  ERROR: empty ## heading in ${fileName}`);
      process.exit(1);
    }

    const body = lines.slice(1).join("\n");

    const propsMatch = body.match(/```yaml props\n([\s\S]*?)```/);
    let props: Record<string, unknown> = {};
    if (propsMatch) {
      props = (yaml.load(propsMatch[1]) as Record<string, unknown>) || {};
    }

    const remaining = body.replace(/```yaml props\n[\s\S]*?```/, "").trim();

    const helpLines: string[] = [];
    const textLines: string[] = [];
    for (const line of remaining.split("\n")) {
      if (line.startsWith("> ")) {
        helpLines.push(line.slice(2));
      } else if (line === ">") {
        helpLines.push("");
      } else {
        textLines.push(line);
      }
    }

    const text = textLines.join("\n").trim();
    const helpText = helpLines.join("\n").trim() || undefined;

    if (!text && props.type !== "branch") {
      console.error(`  ERROR: node "${id}" in ${fileName} has no body text`);
      process.exit(1);
    }

    const node = { id, ...props, text: text || "" } as QuestionNode;
    if (helpText) node.helpText = helpText;

    nodes.push(node);
  }

  return nodes;
}

function readYaml<T>(filePath: string): T {
  return yaml.load(fs.readFileSync(filePath, "utf-8")) as T;
}

function readAllNodeFiles(): Record<string, QuestionNode> {
  const dir = path.join(SRC, "nodes");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort();
  const allNodes: Record<string, QuestionNode> = {};

  for (const file of files) {
    const content = fs.readFileSync(path.join(dir, file), "utf-8");
    const nodes = parseMarkdownNodes(content, file);

    for (const node of nodes) {
      if (allNodes[node.id]) {
        console.error(`  ERROR: duplicate node id "${node.id}" (in ${file})`);
        process.exit(1);
      }
      allNodes[node.id] = node;
    }

    console.log(`  ${file}: ${nodes.length} nodes`);
  }

  return allNodes;
}

// ── Validation ───────────────────────────────────────────────────────────────

interface ValidationResult {
  errors: string[];
  warn: string[];
}

function validate(questionnaire: Questionnaire): ValidationResult {
  const errors: string[] = [];
  const warn: string[] = [];
  const { nodes, clusters, goalTree, entryNodeId } = questionnaire;
  const nodeIds = new Set(Object.keys(nodes));
  const goalIds = new Set(Object.keys(goalTree.goals));
  const clusterIds = new Set(clusters.map((c) => c.id));
  const preconditionIds = new Set(
    questionnaire.gatingPreconditions.map((p) => p.preconditionId),
  );
  const checkItemCluster = new Map(
    questionnaire.checkItems.map((it) => [it.elementId, it.clusterId]),
  );

  if (!nodeIds.has(entryNodeId)) {
    errors.push(`entryNodeId "${entryNodeId}" does not exist in nodes`);
  }

  for (const [id, node] of Object.entries(nodes)) {
    if (node.next && !nodeIds.has(node.next)) {
      errors.push(`node "${id}": next "${node.next}" does not exist`);
    }

    if (node.conditionalNext) {
      for (const branch of node.conditionalNext) {
        if (!nodeIds.has(branch.targetNodeId)) {
          errors.push(
            `node "${id}": conditionalNext target "${branch.targetNodeId}" does not exist`,
          );
        }
        if (branch.condition.nodeId && !nodeIds.has(branch.condition.nodeId)) {
          errors.push(
            `node "${id}": condition references node "${branch.condition.nodeId}" which does not exist`,
          );
        }
      }
    }

    if (node.type === "question" && !node.inputType) {
      errors.push(`question node "${id}" is missing inputType`);
    }

    if (node.clusterId && !clusterIds.has(node.clusterId)) {
      errors.push(
        `node "${id}": clusterId "${node.clusterId}" does not exist in clusters`,
      );
    }

    if (
      node.type !== "end" &&
      !node.next &&
      (!node.conditionalNext || node.conditionalNext.length === 0)
    ) {
      warn.push(
        `node "${id}" (type: ${node.type}) has no next or conditionalNext — dead end`,
      );
    }
  }

  // Goal tree validation
  for (const [id, goal] of Object.entries(goalTree.goals)) {
    if (goal.children) {
      for (const childId of goal.children) {
        if (!goalIds.has(childId)) {
          errors.push(`goal "${id}": child "${childId}" does not exist`);
        }
      }
    }
    if (goal.parentId && !goalIds.has(goal.parentId)) {
      errors.push(`goal "${id}": parentId "${goal.parentId}" does not exist`);
    }
    if (goal.clusterId && !clusterIds.has(goal.clusterId)) {
      errors.push(`goal "${id}": clusterId "${goal.clusterId}" does not exist`);
    }
    if (goal.items) {
      if (goal.decomposition !== "LEAF") {
        errors.push(`goal "${id}": items may only be set on LEAF goals`);
      }
      for (const itemId of goal.items) {
        if (!checkItemCluster.has(itemId)) {
          errors.push(
            `goal "${id}": items references unknown check item "${itemId}"`,
          );
        } else if (goal.clusterId && checkItemCluster.get(itemId) !== goal.clusterId) {
          errors.push(
            `goal "${id}": item "${itemId}" belongs to cluster "${checkItemCluster.get(itemId)}", not the goal's cluster "${goal.clusterId}"`,
          );
        }
      }
    }
  }

  // Cluster applicability references
  for (const cluster of clusters) {
    if (cluster.applicability && !nodeIds.has(cluster.applicability.nodeId)) {
      errors.push(
        `cluster "${cluster.id}": applicability nodeId "${cluster.applicability.nodeId}" does not exist`,
      );
    }
  }

  // Gating preconditions (affectsClusters is derived, so it needs no check here)
  for (const p of questionnaire.gatingPreconditions) {
    if (!nodeIds.has(p.nodeId)) {
      errors.push(
        `gating precondition "${p.preconditionId}": nodeId "${p.nodeId}" does not exist`,
      );
    }
    if (p.requiresPreconditions) {
      for (const pid of p.requiresPreconditions) {
        if (!preconditionIds.has(pid)) {
          errors.push(
            `gating precondition "${p.preconditionId}": requiresPreconditions references unknown precondition "${pid}"`,
          );
        }
        if (pid === p.preconditionId) {
          errors.push(
            `gating precondition "${p.preconditionId}": requiresPreconditions references itself`,
          );
        }
      }
    }
    if (p.tier !== 1 && p.tier !== 2 && p.tier !== 3) {
      errors.push(
        `gating precondition "${p.preconditionId}": tier must be 1, 2 or 3`,
      );
    }
  }

  // Check items
  const seenElements = new Set<string>();
  for (const item of questionnaire.checkItems) {
    if (!nodeIds.has(item.nodeId)) {
      errors.push(
        `check item "${item.elementId}": nodeId "${item.nodeId}" does not exist`,
      );
    }
    if (!clusterIds.has(item.clusterId)) {
      errors.push(
        `check item "${item.elementId}": clusterId "${item.clusterId}" does not exist`,
      );
    }
    if (item.tier !== 1 && item.tier !== 2 && item.tier !== 3) {
      errors.push(
        `check item "${item.elementId}": tier must be 1, 2 or 3`,
      );
    }
    if (item.requiresPreconditions) {
      for (const pid of item.requiresPreconditions) {
        if (!preconditionIds.has(pid)) {
          errors.push(
            `check item "${item.elementId}": requiresPreconditions references unknown precondition "${pid}"`,
          );
        }
      }
    }
    const key = `${item.elementId}@${item.clusterId}`;
    if (seenElements.has(key)) {
      warn.push(`duplicate check item ${key}`);
    }
    seenElements.add(key);

    // Cross-check tier vs. node inputType.
    const node = nodes[item.nodeId];
    if (node) {
      if (item.tier === 1 && node.inputType !== "yes-no") {
        warn.push(
          `Tier 1 check item "${item.elementId}" expects yes-no input but node "${item.nodeId}" is "${node.inputType}"`,
        );
      }
      if (item.tier === 2 && node.inputType !== "rubric") {
        warn.push(
          `Tier 2 check item "${item.elementId}" expects rubric input but node "${item.nodeId}" is "${node.inputType}"`,
        );
      }
    }
  }

  // Resources
  if (questionnaire.resources) {
    for (const r of questionnaire.resources) {
      if (!nodeIds.has(r.nodeId)) {
        errors.push(`resource "${r.resourceId}": nodeId "${r.nodeId}" does not exist`);
      }
    }
  }

  // Unreachable nodes
  const referenced = new Set([entryNodeId]);
  for (const node of Object.values(nodes)) {
    if (node.next) referenced.add(node.next);
    if (node.conditionalNext) {
      for (const branch of node.conditionalNext) {
        referenced.add(branch.targetNodeId);
      }
    }
  }
  for (const id of nodeIds) {
    if (!referenced.has(id)) {
      warn.push(`node "${id}" is never referenced — possibly unreachable`);
    }
  }

  return { errors, warn };
}

// ── Main ─────────────────────────────────────────────────────────────────────

console.log("Compiling questionnaire...");
console.log(`  Source: ${SRC}`);
console.log(`  Output: ${OUT}\n`);

const config = readYaml<RawConfig>(path.join(SRC, "config.yaml"));
const nodes = readAllNodeFiles();

const gatingPreconditions = deriveAffectsClusters(
  config.gatingPreconditions,
  config.checkItems,
);

const questionnaire: Questionnaire = {
  id: config.id,
  title: config.title,
  description: config.description,
  version: config.version,
  clusters: config.clusters,
  entryNodeId: config.entryNodeId,
  goalTree: { goals: config.goalTree },
  nodes,
  gatingPreconditions,
  checkItems: config.checkItems,
  ...(config.resources ? { resources: config.resources } : {}),
  ...(config.softgoals ? { softgoals: config.softgoals } : {}),
};

const { errors, warn } = validate(questionnaire);

for (const w of warn) {
  console.log(`  WARN: ${w}`);
}

if (errors.length > 0) {
  console.error("\nValidation failed:");
  for (const e of errors) {
    console.error(`  ERROR: ${e}`);
  }
  process.exit(1);
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(questionnaire, null, 2) + "\n");

const nodeCount = Object.keys(nodes).length;
const questionCount = Object.values(nodes).filter((n) => n.type === "question").length;
console.log(
  `\n  Done: ${nodeCount} nodes (${questionCount} questions), ${config.clusters.length} clusters, ${config.checkItems.length} check items, ${config.gatingPreconditions.length} gating preconditions`,
);
