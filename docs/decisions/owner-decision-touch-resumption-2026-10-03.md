# Owner direction: resume C1 touch UI and parallel work — 2026-10-03

Recorded by Codex from this session. Owner wording, verbatim:

> Should we unpark it? What does the parked touch UI entail, does it extend what we already have? maybe we should just unpark it

> okay cool yes resume the touch ui slice, and anything we can do in parallel, lets do in paralell

Resume the already-approved [c1-touch slice](owner-decision-chapter-one-plan-2026-10-02.md#12-c1-touch-the-phone-draws-the-new-gameview).
It extends the existing book presenter for installed mechanics and the sampler; the earlier
[touch deferral](https://github.com/lorecrafting/lokacore/blob/f8513671ea7dd84d681876b2e36850129a4b0564/docs/decisions/owner-decision-touch-priority-2026-10-03.md#latest-priority-mechanics-after-pr-137)
is superseded for this slice. Mechanics planning continues alongside it. This direction adds no
clock, combat or broader UI redesign and does not approve the later six-candidate mechanics plan.

## PM execution choices under existing delegation

The owner previously delegated the continuing workflow:

> Whatever you suggest is the best way forward to keep continuuing development and progress on this project

While Claude quota prevents the default Opus review, PM selects a fresh independent Codex primary
reviewer plus a separate Sol review for this bounded C1 touch continuation, extending the
[mechanics-only continuation selection](https://github.com/lorecrafting/lokacore/blob/61254feec2c559c4bd800b72a72abced275bb476/docs/decisions/owner-decision-c1-mechanics-continuation-2026-10-03.md).
This is a PM choice under delegation, not an owner model quote or review approval. Required Release
Simulator interaction evidence and the [delivery workflow](../WORKFLOW.md) otherwise remain in force.

Use separate files for parallel work: touch owns the book presenter, sampler integration owns
source/fixture/app story binding, and read-only planning owns future mechanics briefs. Serialize
shared contracts and merge dependencies. Sampler identity/prose approval and actual integration
remain prerequisites for its final device walk; the owner still supplies Gate C1 human evidence.

PM presentation ordering: an active modal scene owns the visible controls; queue a newly reached
chapter title until that scene ends. This is a presenter sequence, not a change to scene admission
or world time. The UI slice documents and verifies the sequence before handoff.

Effect: [owner rules](../system/owner-rules.md#product-and-scope) and [ROADMAP](https://github.com/lorecrafting/lokacore/blob/15c7d41be6c54208cd37b03aa87420f9f4b90d8e/docs/ROADMAP.md#c1-slices).
