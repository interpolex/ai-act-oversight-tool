## msg-cluster-intervention

```yaml props
type: message
articleRef: "Art.14(4)(d-e)"
next: q-r5
```

The overseer must be able to disregard or reverse the system's outputs and, if necessary, stop the system entirely. The existence of the mechanisms is checked first. Their quality and the overseer's ability to use them are then assessed.

## q-r5

```yaml props
type: question
inputType: yes-no
articleRef: "Art.14(4)(d)"
clusterId: cluster-intervention
next: q-t11
```

Does the system provide controls that allow the overseer to disregard, override, or reverse a system output — for example a button to reject a recommendation, a field to record a different decision, or a documented procedure for doing so?

> If no, Ovr 2 and Ovr 3 are suspended.

## q-t11

```yaml props
type: question
inputType: rubric
articleRef: "Art.14(4)(d)"
clusterId: cluster-intervention
next: q-t12
```

How comprehensive are the override controls — do they cover every type of output the system produces, and are they straightforward to use without requiring technical knowledge or approval from another party?

> Inadequate = no meaningful override capability; Partial = override is possible for some outputs but not others, or requires steps that make it impractical in normal operation; Substantial = override covers all output types and is accessible to the overseer without specialist involvement; Comprehensive = override is clearly documented, covers all outputs, and the overseer's authority to use it is explicitly protected by the deployer's policy.

## q-t12

```yaml props
type: question
inputType: rubric
articleRef: "Art.14(4)(d)"
clusterId: cluster-intervention
next: q-r6
```

Has the overseer been trained on when and how to use the override controls, and does the deployer's policy explicitly protect the overseer's right to override the system without consequence?

> Inadequate = no training and no policy protection; Partial = training exists but the overseer's authority to override is unclear or informally discouraged; Substantial = training covers when and how to override, and written policy protects that right; Comprehensive = training is verified through practice, the policy is communicated to all relevant staff, and override decisions are recorded for audit.

## q-r6

```yaml props
type: question
inputType: yes-no
articleRef: "Art.14(4)(e)"
clusterId: cluster-intervention
next: q-t13
```

Does the system have a stop mechanism — a button, switch, or documented procedure — that brings it to a defined safe state when activated?

> If no, Ovr 5 and Ovr 6 are suspended.

## q-t13

```yaml props
type: question
inputType: rubric
articleRef: "Art.14(4)(e)"
clusterId: cluster-intervention
next: q-t14
```

How well does the stop mechanism actually bring the system to a safe state — does it prevent harm not just during activation but also in the period immediately after the system stops?

> Inadequate = the system stops but the resulting state is undefined or potentially harmful; Partial = a safe state is defined but has not been validated for this deployment context; Substantial = the safe state has been validated for normal operating conditions; Comprehensive = the safe state has been tested under failure scenarios and edge cases relevant to the deployment.

## q-t14

```yaml props
type: question
inputType: rubric
articleRef: "Art.14(4)(e)"
clusterId: cluster-intervention
next: branch-art14-5
```

How easily can the assigned overseer activate the stop mechanism in a real situation — is it accessible without specialist technical knowledge, backend system access, or involvement from another party?

> Inadequate = activation requires technical expertise or third-party involvement that the overseer does not have; Partial = the mechanism is accessible in principle but not in realistic operating conditions; Substantial = the overseer can activate it independently during normal operation; Comprehensive = the mechanism is also accessible under degraded conditions such as system errors or network outages.
