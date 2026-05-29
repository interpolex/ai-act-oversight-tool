## msg-cluster-monitoring

```yaml props
type: message
articleRef: "Art.14(4)(a)"
next: q-r3
```
The overseer must be able to understand what the system can and cannot do, and monitor it during operation. Two things are checked: the quality of the documentation describing the system, and whether the interface gives the overseer adequate ability to monitor in practice.

## q-r3

```yaml props
type: question
inputType: yes-no
articleRef: "Art.14(4)(a)"
clusterId: cluster-monitoring
next: q-t5
```

Does documentation exist that describes what the system can do, what it cannot do, and where it is known to fail or perform poorly?

> If no, both Mon 2 and Mon 3 are suspended, since meaningful monitoring requires a reference point for what normal and abnormal operation looks like.

## q-t5

```yaml props
type: question
inputType: rubric
articleRef: "Art.14(4)(a)"
clusterId: cluster-monitoring
next: q-t6
```

How well does the documentation help the assigned overseer understand what the system can and cannot do in their specific working context?

> Inadequate = vague or generic descriptions that could apply to any system; Partial = covers the main limitations but not deployment-specific failure modes; Substantial = describes specific failure modes and the conditions under which the system may perform poorly; Comprehensive = also covers edge cases, known biases, and how performance may change over time.

## q-t6

```yaml props
type: question
inputType: rubric
articleRef: "Art.14(4)(a)"
clusterId: cluster-monitoring
next: msg-cluster-bias
```

How well does the system's interface allow the overseer to keep track of what the system is doing, spot problems, and respond when something unexpected happens?

> Inadequate = the interface provides no meaningful monitoring capability; Partial = basic status information is available but anomalies are not clearly signalled; Substantial = the overseer can detect anomalies and unexpected behaviour through the interface; Comprehensive = the interface also supports timely response and provides enough context to act without external tools. Suspended if Del 1 or Del 4 was answered No
