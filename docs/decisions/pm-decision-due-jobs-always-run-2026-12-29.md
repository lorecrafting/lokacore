# PM decision: what is due may always run (2026-12-29)

**Found** by the engine audit (finding 1, `loka-tf2yw.15`): with 65 or more repeating jobs due at one
instant, the tick faulted `budget_exceeded` on `created_jobs` (64), because each due job schedules its
next run. The clock stayed where it was, so every later tick met the same jobs, and time never moved again.

**So** `created_jobs` counts the jobs a proposal adds beyond those it completes: a due job's next run
takes its place. No number in the [composition profile](../spec/conformance/composition-profile.json)
changes, and one command that sets things burning is still cut at 64
([Fire](../system/mechanics.md#fire-toolbox-row-w22)).

- What still bounds an instant: `due_jobs_per_advance` and `pending_jobs` (1,024 each), and
  two limits all its due jobs share, met with far fewer jobs. `operations` (4,096 rows written): 500 hourly
  restocks of 7 items stop time, and so do 100 of 45. `created_jobs` (64 newly added): 64 `clock_hour`
  rules with an `after` run, 65 stop time. Such worlds stopped before this change too.
- A world that starts with more than 1,024 timers could never pass its first hour, so the compiler
  refuses it, and warns past 512 ([Timers](../system/cartridge.md#timers)).
- No saved shape changes and `kernel_api` stays: a faulted tick wrote nothing, so a save that was
  stuck goes on from where it stopped.

**Not chosen:** raising 64, which would let one command add as many (the Fire budget rests on it);
counting only the root command's jobs, which needs a second count carried through every composition.

**Open** (audit finding 2, `loka-tf2yw.21`): what a tick that still faults should do instead of retrying for good.
