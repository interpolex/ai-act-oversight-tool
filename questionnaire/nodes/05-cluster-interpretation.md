## msg-cluster-interpretation

```yaml props
type: message
articleRef: "Art.14(4)(c)"
next: q-r4
```

The overseer must be able to correctly interpret what the system's outputs mean. Two things are checked: whether adequate interpretation tools or guidance have been provided, and whether the overseer is equipped to use them in their specific context.

## q-r4

```yaml props
type: question
inputType: yes-no
articleRef: "Art.14(4)(c)"
clusterId: cluster-interpretation
next: q-t9
```

Has the provider supplied tools or materials to help the overseer interpret the system's outputs — for example explanations of how outputs are produced, visualisations, confidence scores, feature importance indicators, or written interpretation guidance?

> If no, both Int 2 and Int 3 are suspended.

## q-t9

```yaml props
type: question
inputType: rubric
articleRef: "Art.14(4)(c)"
clusterId: cluster-interpretation
next: q-t10
```

How adequate are the interpretation tools for the overseer's actual task — do they explain both what the output means and where it may be unreliable or misleading?

> Inadequate = outputs are presented with no explanation; Partial = explanations cover what the output means but not where it may be wrong; Substantial = explanations cover both output meaning and the main conditions under which outputs may be unreliable; Comprehensive = also covers less obvious failure cases and helps the overseer distinguish reliable from unreliable outputs in context.

## q-t10

```yaml props
type: question
inputType: rubric
articleRef: "Art.14(4)(c)"
clusterId: cluster-interpretation
next: msg-cluster-intervention
```

How well is the assigned overseer trained or prepared to actually use the interpretation tools in their day-to-day work with this system?

> Inadequate = no training provided; Partial = generic training on the tool exists but is not specific to the overseer's role or context; Substantial = role-specific training has been provided covering how to apply the tools to real outputs in this deployment; Comprehensive = training is accompanied by documented competency checks confirming the overseer can apply the tools correctly.
