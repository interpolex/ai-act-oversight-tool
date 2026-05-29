## branch-art14-5

```yaml props
type: branch
conditionalNext:
  - condition: { type: answer-equals, nodeId: scope-q2, value: "yes" }
    targetNodeId: msg-cluster-biometric
  - condition: { type: always }
    targetNodeId: end-assessment
```

Checking if Article 14(5) applies...

## msg-cluster-biometric

```yaml props
type: message
articleRef: "Art.14(5)"
next: q-g12-procedure
```

This cluster applies only if the system is used for biometric identification. If it does not apply,  his cluster is skipped and marked as not applicable. For systems that do fall in scope, no action may be taken on an identification result until it has been independently verified by at least two qualified people — unless a law explicitly determines that requirement to be disproportionate.

## q-g12-procedure

```yaml props
type: question
inputType: yes-no
articleRef: "Art.14(5)"
clusterId: cluster-biometric
next: q-g12-quals
```

Is there a documented procedure requiring that every identification produced by the system is independently checked by at least two people before any action is taken on it?

> If no, Bio 2 and Bio 3 are suspended.

## q-g12-quals

```yaml props
type: question
inputType: rubric
articleRef: "Art.14(5)"
clusterId: cluster-biometric
next: q-t16
```

How well qualified are the people performing the verification — do they have the knowledge, training, and authority to genuinely assess whether the system's identification is correct, and do they operate independently of each other?

> Inadequate = no formal qualifications or independence requirement; Partial = verifiers have relevant qualifications but independence is not structurally guaranteed; Substantial = verifiers are qualified, operate through independent reporting lines, and have the authority to delay action; Comprehensive = also includes documented competency assessments, a process for resolving disagreements between verifiers, and the authority to reject an identification outright.

## q-t16

```yaml props
type: question
inputType: rubric
articleRef: "Art.14(5)"
clusterId: cluster-biometric
next: q-g13
```

How reliably does the deployer's process ensure that no action is taken on a biometric identification before both verifications are complete?

> Inadequate = actions are routinely taken on unverified identifications; Partial = informal review takes place but there is no enforced hold; Substantial = a documented hold-and-review process is in place and followed; Comprehensive = the hold is enforced by the system or workflow itself, logged for audit, and exceptions require documented authorisation.

## q-g13

```yaml props
type: question
inputType: yes-no
articleRef: "Art.14(5)"
clusterId: cluster-biometric
next: end-assessment
```

(Advisory) Has a relevant law explicitly determined that the dual-verification requirement is disproportionate for this specific system and context — for example in law enforcement, border control, migration, or asylum processing?

> Disproportionality is determined by an external authority, not by the system designers. Recorded as a flag for manual review.