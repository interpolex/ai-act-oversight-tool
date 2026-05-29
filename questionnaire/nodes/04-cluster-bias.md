## msg-cluster-bias

```yaml props
type: message
articleRef: "Art.14(4)(b)"
next: q-t7
```

The provider must give the overseer the means to recognise and resist the tendency to over-rely on AI outputs. One scored item checks whether those means exist and are adequate. One advisory item checks whether the deployer's working practices support that goal.

## q-t7

```yaml props
type: question
inputType: rubric
articleRef: "Art.14(4)(b)"
clusterId: cluster-bias
next: q-t8
```

How well has the provider equipped the overseer to notice and resist the tendency to trust the system's outputs without sufficient independent thought — through training materials, interface features such as confidence indicators or mandatory review steps, or procedural safeguards?

> Inadequate = no materials or features addressing over-reliance; Partial = generic warnings that automation bias exists, with no system-specific guidance; Substantial = system-specific guidance on when the system is most likely to be wrong, plus interface cues prompting independent evaluation; Comprehensive = also includes procedural countermeasures such as mandatory dual review or periodic recalibration checks.

## q-t8

```yaml props
type: question
inputType: yes-no
articleRef: "Art.14(4)(b)"
clusterId: cluster-bias
next: msg-cluster-interpretation
```

(Advisory) Does the deployer's day-to-day working environment actively support the overseer in questioning the system's outputs — for example through dual-review requirements, random audits of decisions, or independent verification steps?

> A No answer does not affect the cluster score but must be recorded as an advisory risk in the compliance report.