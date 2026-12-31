# PM decision: what falls due at one instant runs in a fixed order (2026-12-31)

**Found** (`loka-6tddw`) after the death and birth pair of `loka-kgd.229`: two due jobs of one
instant that wrote the same row did so in two writer groups, and the whole advance faulted `conflicting_write`. The
clock stayed, the same jobs came due again, and time never moved in that save. So did one job when the rule that answered
its own event wrote the row the job had just written. An hourly rule that moves a person at the hour of their own schedule
was enough. Which job ran first followed the job id, a hash.

**So** jobs of one instant run one after the other, as jobs of earlier instants already did, in one fixed order of kinds:
bodies and fights, the world's routines, the story's rules, quest deadlines
([the table](../system/protocol.md#order-of-one-instant)). A later job reads what the earlier ones left and joins the writer
group of any row it also writes, so the later one has the last word.

For an author: "When several things fall due at the same instant, they happen one after the other in a fixed order: first
bodies and fights, then the world's own routines, then the story's rules, and quest deadlines last. If two of them change
the same thing, the later one has the last word."

- The story's rule beats a person's schedule, a wage and a door a walker locks: it is what the author wrote for that hour.
- Deadlines come last, so a quest resolved at that very moment counts.
- Within a kind the definition key decides. Between two jobs of one kind and one key the job id does; either may win.
- An advance's one clock job sorts and writes at the last hour it tells, not at the advance's end, so one long wait equals
  the same wait with a stop at that hour. Written at the end, a later job of the same wait found a pool changed in its
  future, and the press was refused.
- `compose` keeps its refusal: two writer groups on one row still fault. Only the host's due jobs join.
- A birth still passes over a slot its own instant wrote ([record](../system/mechanics.md#slot-written)).
- Gone: the check that a deer's sight handed over the group of its fight. It refused every wait in which a cornered
  deer's sight fell between two rounds of that fight.
- No saved shape changes and `kernel_api` stays: a faulted tick wrote nothing, so a stuck save goes on when it opens.

**Replaces** the point on equal deadlines of the [C3 record](pm-decision-c3-living-hounds-2026-10-05.md) (job id order and
distinct writer groups), and the same words about sight, fight and plan in the [D7 record](pm-decision-d7-deer-2026-10-06.md).
C3 kept them apart to avoid a change to the scheduler; no other reason is recorded.

**Not chosen:** joining only, in job id order (nothing faults, but who wins is a hash and one wait can differ from its
steps); or keeping the groups and dropping the job that conflicts (a quest step, an item or a death could be lost).

**Known limits:**
- A restock onto a keeper killed at that instant still puts the item on the dead keeper, out of reach, as any later restock
  does.
- What else [can stop time](pm-decision-each-due-job-its-own-budget-2026-12-29.md) stays as that record says.
