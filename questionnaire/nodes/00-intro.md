## intro

```yaml props
type: message
next: scope-q1
```

Welcome to the EU AI Act Article 14 Human Oversight Compliance Assessment.

This tool walks you through Article 14's obligations grouped into clusters. Each item is partitioned into a testability tier:

- **Tier 1** items confirm whether a required artifact or mechanism exists (yes/no).
- **Tier 2** items use a four-level rubric where you judge how comprehensive the supporting evidence is.
- **Tier 3** items are surfaced as advisory flags and are not part of the scored verdict.

Cluster verdicts apply AND-logic across items, with explicit OR-decomposition for Article 14(3) and Article 14(5). Softgoals and Tier 3 items appear alongside the verdict but never determine it.

## scope-q1

```yaml props
type: question
inputType: yes-no
articleRef: "Art.14(1)"
conditionalNext:
  - condition: { type: answer-equals, value: "yes" }
    targetNodeId: scope-q2
  - condition: { type: answer-equals, value: "no" }
    targetNodeId: scope-not-applicable
```

Is your AI system classified as high-risk under the EU AI Act?

> High-risk AI systems are those listed in Annex III of the EU AI Act, or those used as safety components of products covered by EU harmonisation legislation listed in Annex I.

## scope-not-applicable

```yaml props
type: end
```

Article 14 human oversight requirements apply specifically to high-risk AI systems. Since your system is not classified as high-risk, this assessment does not apply. Consider reviewing whether your system falls under other AI Act obligations (e.g., transparency requirements for limited-risk systems).

## scope-q2

```yaml props
type: question
inputType: yes-no
articleRef: "Art.14(5)"
next: msg-gating
```

Does your system perform real-time or post remote biometric identification of natural persons (Annex III, point 1(a))?

> A "yes" answer activates the Biometric Verification cluster (Art.14(5)). A "no" answer skips that cluster entirely.
