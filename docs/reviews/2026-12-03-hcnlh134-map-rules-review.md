# Review: Build map rules for #863 (PR #864, loka-hcnlh.134, docs only)

- PR #864, branch `design/134-map-rules`. Reviewed at `cc9a04780346f11e339e7106411f12714439cb97`, against #863 at `94caa4e68`.
- Governing: [builder UX audit](../design/builder-ux-audit-2026-12-02.md) F3.1, F3.3-F3.5; [Author mode](../system/book-ui.md#author-mode-dev-only).
- CI at the head: graph-diff succeeded; ci and book-e2e were in progress (not waited on).
- Verdict: **APPROVE WITH NOTES** (no blockers; two should-fix, one nit).

## Must be true (written before the diff)

1. Each rule states #863's behaviour, or the behaviour #863's fix round builds (the Room sheet's ＋ opens the new room named).
2. Its cites and anchors resolve.

## Checks run

- These rules match the code at #863's head:
  - **Building…:** Held wins the text (`Build.tsx:274`). The dim is set per 2xx `io.post` and cleared on the next push (`roomedit.tsx:61`, `Build.tsx:152`). A line's words go to `/edit` directly (`field.tsx:276`), so they never dim.
  - **＋ on the current room when nothing is selected:** `map.tsx:233`.
  - **The rule inset:** `map.tsx` `resized`.
  - **The new room's `def:` sheet opens with focus in its name:** `map.tsx:228-229`.
  - **Control names and the disabled control:** `map.tsx:27-31`; `mapcontrols.tsx:12-36` (`type.label` in `dim`, `flex: 1`).
- The Room sheet ＋ rule (`book-ui.md:1452-1453`) is not in #863's head yet. The developer is building it in the fix round (review-863 B1). Check it at the fix re-check.
- Cites rerun:
  - `#author-mode-dev-only` resolves to `## Author mode (dev only)` (book-ui.md:914).
  - "Confirming above" resolves to book-ui.md:938.

## Findings

- **S1 should-fix, `docs/system/book-ui.md:1426-1427` ("never on a press").** `mapcontrols.tsx:34` clears the name on `onPressOut`, so a press does clear it. Scenario: on the web, the author hovers `+`, sees `Zoom in`, clicks, and the name goes while the pointer is still over the control. Fix one side: the rule says "or a press ends", or the code clears on hold-end only.
- **S2 should-fix, `docs/system/book-ui.md:964` ("from a Build write (any but a line's words)").** The strip's Undo (`Build.tsx:194`) and Recent's Undo (`recent.tsx:48`) call `api` directly, so they never dim. The Undo chip's put-back does dim (`putBackIds(io)`). Scenario: the author undoes from Recent. The page rebuilds undimmed, with no `Building…`, against a rule that says every Build write dims. Fix: add "or an Undo" to the exception, or route both Undos through `io.post`.
- **N1 nit, `docs/BOOK-UI-COMPONENTS.md:292`.** "the Book under the strip at `opacity.disabled`" has no verb ("draws at").
