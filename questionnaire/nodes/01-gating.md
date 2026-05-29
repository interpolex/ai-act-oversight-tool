## msg-gating

```yaml props
type: message
title: Gating Preconditions
articleRef: "Art.14(1)"
next: gate-t1
```

These questions must be answered before the cluster checks. If a precondition is not met, the dependent questions are marked as suspended — meaning they cannot be meaningfully assessed until the precondition is satisfied.

## gate-t1

```yaml props
type: question
inputType: yes-no
articleRef: "Art.14(1)"
clusterId: cluster-delivery
next: gate-r1
```

Did the provider deliberately design the system's interface to support human oversight during operation — for example by deciding what information to display to the overseer, what controls to provide, and how outputs are presented?

> If no, every runtime question across all clusters is suspended, since the interface is the channel through which all oversight is performed.

## gate-r1

```yaml props
type: question
inputType: yes-no
articleRef: "Art.14(1)"
clusterId: cluster-delivery
next: msg-cluster-delivery
```

Does the assigned overseer have access to the system's interface tools during normal operation — are the controls and information displays actually available to them at the point where oversight is needed?

> If no, every overseer runtime question across all clusters is suspended.