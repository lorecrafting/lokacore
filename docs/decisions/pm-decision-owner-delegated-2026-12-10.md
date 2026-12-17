# PM decision on owner delegation: four open questions — 2026-12-10

The owner said, quoted: "keep going until all done, and the things that need me, please make decide for me
what's best". The PM decided the questions then open, as below. Each can be overruled by the owner.

## F5.1: an unwritten name out of Build

[Audit F5.1](../design/builder-ux-audit-2026-12-02.md): a new thing's unwritten name showed as `~` in play.
**Decision:** out of Build it draws as the same blank captioned line Build draws, named `Unwritten name, open` as every Book link is,
and still plays; never `~`, never a key. **Why:** ruling 9 (the owner never sees `~`) holds everywhere, and
an unwritten line cannot ship (the release check refuses it), so only the owner's own preview is affected.
Spec: [Book UI, Unwritten links](../system/book-ui.md).

**Owner, same day:** "no ~ anywhere please" (after a side note that plain unwritten lines, such as a
room's description, still showed `~` in play). So the Book's own line (`book/Text.tsx`) draws every `~`
that stands as a word of its own as a ruled gap, in every build and in Build; the builder's blank captioned
lines above are unchanged. A `~` inside a word is left as written. Spec: [Book UI, Unwritten words](../system/book-ui.md).

## F5.3: a thing's room line on the page (loka-hcnlh.152)

**Decision:** option (b). In Build only, each person's and item's room line draws as a ghost-style line
under its name, editable in place; the player's Book still never draws a room line. **Why:** room lines are
the owner's player-facing words, and editing words where they are read is Build's purpose. Its own slice.

## Turn on dev (loka-hcnlh.65)

The owner ruled on 2025-11-25 to hide `dev` from the World tab's Turn on list; it had not shipped. Shipped
with this record.

## Three retro items

`loka-pe2pb` (mutate_diff locks its worktree), `loka-kc1oj` (merge_pr without stashing the owner's dirty
files) and `loka-etwuk` (merge part A of a stacked slice without closing its issue): approved for the next
housekeeping PR. **Why:** each has evidence from this session and saves a step or a risk per merge or push.

## F4.9: Close and Back on the Build sheets (loka-hcnlh.159)

On 2026-12-16, under the same delegation.
[Audit F4.9, F13.2](../design/builder-ux-audit-2026-12-02.md): a sheet's only button was Back, which
stepped through every sheet opened before it, and on a phone the sheet covers the page's Leave.
**Decision:** `Close` at every sheet's top right closes the whole stack, back to the page. Back goes to
the parent, one level. A sheet's parent is the sheet it was opened from as a child: Fields its Room,
Person or Item sheet; a dialogue its Person; a part, list item or mechanic sheet its owner. A jump to
another definition (Referred to by, Go to <room>, a search or palette pick) replaces the top sheet
instead of stacking over it; `Go to <room>` opens no sheet (it starts play in the room), so it has none
to replace. Opening a sheet already in the stack pops back to it, so none shows twice. The Flow
walk's Back still steps along its trail first. On a phone `Close` is a touch target in the sheet's
header. **Why:** one press out of a deep stack, and Back that means one step up rather than every step
taken. Spec: [Book UI, Sheets](../system/book-ui.md).
