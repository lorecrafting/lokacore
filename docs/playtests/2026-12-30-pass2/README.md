# Playtest pass 2 (2026-12-30)

One blind AI playtest (Fable) of the showcase in the web Book at 390 by 844, at `c880d179c`: seven districts, the PM's
triage below. The [report](report.md) has every finding, its cause where traced, and what was not covered. The archive
keeps the shots 006, 014, 031, 041, 045, 079, 122 and 124; other shot numbers in the report were not kept.

| Goes to | Findings |
|---|---|
| loka-ui449 | bug 6, in part: after the rise the death line is told again, below the revival lines |
| loka-zdq12.7 | bug 5: a fight too fast to read |
| loka-jc23s | bugs 1 to 4, 7 to 14, 16 to 20 and the stale list: the showcase's own content |
| loka-13cvr | bug 15 and the chips' minutes |
| loka-v1wne | bugs 21 to 23 and the looks at 390 |
| the owner, as a list | lines only new words can fix; what to do next after the inn; people with only Look |

PM check of the causes: bugs 1, 2, 8, 12 and 15 read in the source and right. Bug 3: the engine has a
[target choice](../../system/mechanics.md#target-choice-in-the-same-room-toolbox-row-6a), so what is missing is the
showcase's setting or the page's button. Bug 5 is not a wrong
number: the Book draws the number and its label from one value; the shot shows round one and the label was read after
round two. Bug 6: the waking line on the death page is the design for a world without
[`wake_after`](../../system/mechanics.md#waking-later-loka-czoln); the showcase gets it with its other content fixes.
The other causes are as reported.

Good and worth keeping: every reload and reopen was exact, even mid-death; the law loop; the Tidewater puzzles; refusals
that name the need.
