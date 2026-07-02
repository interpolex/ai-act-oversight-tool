## intro

```yaml props
type: message
next: scope-q1
```

This tool helps you assess how well a high-risk AI system meets the **human oversight** requirements of **EU AI Act Article 14**.

It guides you through a series of plain-language questions, grouped into the key themes of effective oversight — understanding and monitoring the system, guarding against automation bias, interpreting its outputs, and being able to override or intervene. Your answers are traced back to the specific legal obligations they address, so the result is a **structured, explainable picture** rather than a simple pass or fail. The tool is designed to *support* your compliance work, not to decide it for you.

To use it, answer each question honestly based on your system and its documentation. At the end you receive a scored breakdown by theme, highlighting strengths, gaps, and guidance on where to focus next.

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
