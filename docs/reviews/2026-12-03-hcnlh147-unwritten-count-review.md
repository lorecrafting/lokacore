# Review: Book UI ruling, Build's page count on the Checks badge (PR #861, loka-hcnlh.147)

- PR #861, branch `design/147-unwritten-count`. Reviewed at `1efef265afc105150eeb408715ed6b5f733f586f`. Docs only.
- Governing: [book-ui.md Author mode, Checks](../system/book-ui.md#author-mode-dev-only) (:994-1006), [Walk keys](../system/book-ui.md) (:944), [Line placement](../system/book-ui.md#line-placement) quiet (:340-349, :401); [builder-words.md](../design/builder-words.md) Added.
- CI at the head: graph-diff succeeded; ci and book-e2e in progress when read.
- `/code-review`: not reported in the PR body (N2).
- Verdict: **APPROVE WITH NOTES** (one should-fix, two nits).

## Must be true (written before the diff)

1. M and N count the same unit (text keys), and M's set is a subset of N's, so `M ≤ N` holds in every state the badge shows.
2. The rule is buildable from what the client has: `badge()` input, the walk set, and when M recomputes.
3. It adds no announcement or press that contradicts the quiet/live-region rules.

## Checks run

- Cites hold. `badge()` is build.ts:131-138 (doc 131, body 132-138), N = `Object.keys(placeholders).length` (:136), one per `<key>: unwritten` row (:123). `boxes`/`box` at field.tsx:175-177, keyed by text key. Per-line walk boxes `${key}\n${i}` are `blank: false` (field.tsx:145), labels are left out (:104, :185), and `]` is the unwritten-only walk (prose_rules.ts:76). So M is a set of text keys inside N's set.
- Quiet rule: consistent. The badge is not a log line. It sits in no live region, like "Quiet is visual only" (:401), and "the page's own redraw is the feedback" (:349).

## Findings

- **S1 should-fix**, book-ui.md:998-1001 ("after ` · N unwritten`", "so M is never more than N"). A refused compile writes no `placeholders.json` (lib/mix/tasks/loka.compile.ex:54, status 0 only). `cards()` then pushes `placeholders: {}` (kernel/ts/play/author.ts:167), the server merges it over the last message (kernel/ts/play/live.ts:236), and `hear` takes it whole (Build.tsx:150). So N = 0. The page keeps playing the last good build (`kept`) and draws its `~` lines, and `]` still walks them. Here M > 0 = N, there is no `N unwritten` segment for ` · M here` to follow, and the rule does not say whether to show `Checks · 1 refused · 5 here` or hide M. This is the normal state while authoring. Fix: one clause, e.g. "only when M and N are both nonzero", or rule the refused case.
- **N1 nit**, book-ui.md:1001-1003. While a field is open its line is drawn with no `box` ref (field.tsx:132-138), so its entry is deleted (:177). A count read from the walk set drops by one while an unwritten field is open and comes back on Cancel. Say whether the open field counts.
- **N2 nit**, PR body: no `/code-review` result reported.
