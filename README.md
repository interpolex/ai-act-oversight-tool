# AI Act Article 14 — Human Oversight Compliance Tool

A scored compliance-assessment tool for **Article 14 of the EU AI Act** (human
oversight of high-risk AI systems). It is built from a Goal-oriented Requirements
Language (GRL) decomposition of Article 14: a guided questionnaire feeds a tiered
scoring engine that produces weighted **cluster verdicts** and a global verdict,
with full traceability back to the legal clauses and softgoals.

The tool is exploratory — it is designed to **support** a compliance assessment,
not to decide compliance.

## Prerequisites

- **Node.js 20.19+ or 22.12+** (required by Vite 8)
- npm (ships with Node)

## Quick start

```bash
npm install
npm run dev
```

`npm run dev` compiles the questionnaire and starts the Vite dev server; open the
printed local URL in your browser.

> **Note on generated data:** the runtime questionnaire
> (`public/questionnaires/article14.json`) is **generated** from the authoring
> source and is intentionally not checked in. The `dev`, `build`, and
> `record-demo` scripts run the compile step automatically. If you ever need it
> on its own, run `npm run compile`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Compile the questionnaire, then start the Vite dev server |
| `npm run build` | Compile, type-check (`tsc -b`), and build the production bundle |
| `npm run preview` | Serve the production build locally |
| `npm run compile` | Generate `public/questionnaires/article14.json` from the source |
| `npm test` | Run the unit test suite once (Vitest) |
| `npm run test:watch` | Run the test suite in watch mode |
| `npm run lint` | Lint with ESLint |

## How the questionnaire is authored

The questionnaire is **compiled from source**, so the model stays the single
source of truth:

- `questionnaire/config.yaml` — clusters, gating preconditions, check items, the
  GRL goal tree, and softgoals.
- `questionnaire/nodes/*.md` — the question wording and flow for each section.
- `scripts/compile-questionnaire.ts` — validates the source and emits
  `public/questionnaires/article14.json`. Validation fails the build on dangling
  references (goals, clusters, preconditions, check items), tier/input mismatches,
  and similar inconsistencies.

Edit the YAML/Markdown source and re-run `npm run compile` (or just `npm run dev`)
to regenerate the runtime data.

## Project structure

```
questionnaire/        Authoring source (config.yaml + nodes/*.md)
scripts/              compile-questionnaire.ts (source → JSON), record-demo.ts
src/
  engine/             scoring-engine.ts, evaluator.ts, softgoal-engine.ts
  lib/                softgoal-trace.ts (goal-tree traceability)
  components/         React UI (questionnaire flow + results views)
  types/              Shared TypeScript types (questionnaire, scoring)
public/questionnaires/  Generated article14.json (git-ignored)
```

## Testing

The scoring engine and evaluator are covered by Vitest unit tests
(`src/engine/*.test.ts`): tier scoring and thresholds, the gating-precondition
cascade, AND/OR cluster verdicts, within-cluster vs. global status precedence,
applicability, and advisory handling. Run them with `npm test`.
