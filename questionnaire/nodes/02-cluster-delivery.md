## msg-cluster-delivery

```yaml props
type: message
articleRef: "Art.14(3)"
next: q-t2
```

The provider must either build oversight measures into the system, specify measures for the deployer to implement, or do both. Both options are checked independently to ensure neither is used as an excuse to avoid the other.

## q-t2

```yaml props
type: question
inputType: yes-no
articleRef: "Art.14(3)(a)"
clusterId: cluster-delivery
next: q-t3
```

Has the provider built oversight measures directly into the AI system — for example monitoring dashboards, alerts, logging, or review steps that are part of the system itself?

> If no, the G3 item in the Delivery cluster is suspended and the OR-decomposition relies entirely on G4.

## q-t3

```yaml props
type: question
inputType: yes-no
articleRef: "Art.14(3)(b)"
clusterId: cluster-delivery
next: q-t4
```

Has the provider produced a document that tells the deployer which oversight measures they are responsible for putting in place — for example operator training requirements, review procedures, or escalation protocols?

> If no, the G4 item in the Delivery cluster is suspended.

## q-t4

```yaml props
type: question
inputType: rubric
articleRef: "Art.14(3)(b)"
clusterId: cluster-delivery
next: q-r2
```

How well has the deployer actually put the provider's specified oversight measures into practice?

> Inadequate = measures not implemented; Partial = some measures in place but key ones missing; Substantial = most measures in place with minor gaps; Comprehensive = all measures implemented and verifiably in operation.

## q-r2

```yaml props
type: question
inputType: yes-no
articleRef: "Art.14(3)(b)"
clusterId: cluster-delivery
next: msg-cluster-monitoring
```

Has the deployer received the provider's specifications describing which oversight measures the deployer must implement?

> If no, the deployer-side checks in the Delivery cluster are suspended.
