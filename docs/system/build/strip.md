# Build: the strip

- **Build** (the in-game builder, [builder mode §4.1, §5](../../rnd/in-game-builder-mode-2026-11-19.md)). A strip a
  touch target tall sits above the Book, outside its page and chrome row, in the Book's current palette, night included,
  as do its sheets. It carries the Build switch (a switch named `Build`, its on state shown by more than colour) and a
  polite live status: `The page updates when you leave this box` while the server holds compiles and writes wait under
  the Hold (a Hold with none waiting says nothing), or `Updates paused` where leaving the box would not end it (*Hold*),
  else `Building…` from a Build write (any but a line's words, which show at once: *Confirming*), every Undo included
  (the strip's chip and Recent's), until the server's next message, else nothing. From that write to that message the
  Book under the strip stays drawn and pressable but dims, Held or not (audit F3.5). While Build is on its buttons
  follow, always in this order: `Add`, `Project`, `Map` and `Checks N`, then Undo at its right end, its name cut short
  where the phone has no room. In the strip over the page, or on a phone under it, stands the news line, always there
  while Build is on: a status, a replay note, `Previewing: …`, `Playing the last good build` or a refusal that cannot be
  seen beside its press comes and goes in it, so it moves nothing (loka-4ndk5) and covers nothing: the play line at its
  left end is cut short where a phone has no room for both, and only a long refusal, or on a phone a status beside a
  fight's `Next round`, takes a second line. A line left unsaved adds only its count in `Checks N`. The last compile's
  timing is the playtest page's, not the strip's (audit F2.1). Turning Build on or off changes no game state; leaving
  Build closes every sheet. A box, wherever it is (a line of the Book, the description Tab opens, a page's or a
  sheet's), holds compiles from the first letter typed in it until it is left or gone: saved, Esc, its sheet closed, the
  page left. The cursor alone holds nothing, but a press that makes or opens a new page with a box to write in does,
  from the press until the cursor leaves that page's box: its compile's reload would come between the letters. Going
  straight to another box hands the Hold to that one, with no gap (a search box saves nothing and is handed none; a new
  page drawn while the cursor is in one leaves it there); a press that leaves a box is over before the Hold ends; and
  only a Hold it took is released (`build/hold.ts`; loka-mgcff.24). With nothing held, a compile reloads the Book, but **never
  between two presses made close together** (`build/hold.ts` `oncePaused`; loka-mgcff.29): the reload waits until the
  author has pressed and typed nothing for a second, letters in a search box included, though not arrows, scrolling or
  the mouse moving. It waits five seconds at most, so someone who never pauses gets the compile too; a box typed in
  meanwhile keeps it out until that is left, and the five seconds then start again. A page that was too busy to hear a
  press, as while it takes the compile in, looks once more before it reloads. The page stands until the new one answers:
  a press that writes by then, or a letter in a box, keeps it, and the reload waits again. While it waits the strip says
  `Building…` still. Only the author preview waits: the plain dev preview reloads at once, and a release never does.
  Over the reload Build, the open sheet and its scroll are kept beside the place and come back. So does a box the reload
  still finds the cursor in, a line of the Book opened again, with its unsaved words and the caret where it was
  (`build/back.ts`), and what is being searched for in Project, the cursor in its field; and a box only just left has
  its caret where it was when the author comes back to it, unless coming to it selects its words (Tab). A second reload
  close behind the first keeps the same (loka-mgcff.29). Until the new page has drawn itself and the open page is read,
  eight seconds at most, the window shows the page as it was, which takes no press, never an empty window
  (`build/stay.ts`). The plain dev preview and a release draw no strip.
- **Safe areas** (phone). The page draws under the notch and home bar (`viewport-fit=cover`); the
  document behind the Book is painted the Book's current paper, night included, so no light band
  shows at an edge or in an overscroll. The Build strip pads its top and sides by the safe-area
  insets; a sheet risen from below pads its bottom by the home-bar inset.
- **Undo** (loka-hcnlh.132). After each saved Build write a button `Undo <what>` shows on the strip until the next write
  (which takes it over) or leaving Build; `<what>` names the write, on a phone only to who hears it ([builder
  words](../../design/builder-words.md)). `New` in Project, and Add's `Rule` and `Cutscene`, show it too. It outlasts
  the reload a structural compile brings, but only while Build is on and the author server's journal still holds every
  write of it as its newest Build writes (journal ids never repeat across server restarts), so a kept chip never undoes
  another write; any other write (Recent's undo too) ends it, a refused one does not. A gesture of several writes (Add's
  make and place, `Join…`, a barrier) shows it as each write answers, naming every write so far, so a reload or a cut
  call before the next write lands leaves a chip that puts back what was written, whole. A cut write ends it when the
  journal shows it landed after all, as any other write does; a journal that cannot be read hides it on the open page,
  which cannot tell whether the cut write landed, and keeps it for the reload's journal check (loka-hcnlh.164, .167). A
  press hides it at once and undoes exactly that write; success says nothing (the line's old words return) and brings
  back the button for the write before it, as far as 30 back (loka-mgcff.14). An Undo, there or in `Recent changes`,
  that takes back what `New` made closes its page to the page before it, a fact's too, whose `facts.json` may stand for
  the rest; an Undo of `Move to area` closes none, nor does one whose answer does not say the thing is gone. In `Recent
  changes` a refused Undo says why under its own row. A refused or unsent undo shows, politely, `<name> changed since;
  not undone.` on the news line and `Open source` in Undo's place, until the next write. No redo.
- **Add** (audit F2.3, F7.1, F8.1, F10.1). While Build is on the strip carries a button `Add` before `Project`; it opens
  the Add sheet, or closes it when that is the top sheet. With another room's page open its room rows are of that room
  and name it (`Person in The Quay`; loka-mgcff.14). Its rows, each the path that already makes the thing: `Room next to
  this` over the Book's room's `＋` per open side (its page's `New room`); `Person here` and `Item here` (the page's Add,
  no templates); `Conversation` and `Shop` for the newest person's own page on the stack, else the one whose page the
  Book shows, else the one open in place (that page's `＋ Add conversation` and `＋ Add shop`), each saying `spoken by
  <name>` or `sold by <name>` under it; with no person open both are greyed (`open a person first`), since a dialogue
  needs a speaker and Project's New would bind the world's first person; then `Cutscene` and `Rule` (Project's New
  cutscene and New rule) and `More…`, which opens the Project panel at `＋ Add something`. With no room in the Book the
  room rows are greyed (`the Book shows no room yet`). The Add sheet stays under the sheet a row opens, so Back returns
  to it.
- **Checks.** While Build is on the strip carries a button `Checks N`, N the not saved, refused, to look at, not
  confirmed and unwritten counts together, plain `Checks` at none (audit F2.4, F13.1); it stands out while a line or a
  field is not saved ([author-mode marks](../../BOOK-UI-COMPONENTS.md#component-catalogue)). It opens the Checks sheet,
  or closes it when open. The sheet's title is the badge: `Checks`, then ` · N not saved`, ` · N refused`, ` · N to look
  at`, ` · N not confirmed`, ` · N unwritten` for each nonzero count, in that order (never `~`, ruling 9; this and the
  page count replace §4.1's `~ 4 here · 41`). **Page count** (loka-hcnlh.147, the owner's writing gauge): after ` · N
  unwritten`, ` · M here`, M the unwritten text keys the drawn page holds, a choice's label and a line whose field is
  open included (so opening a field or Cancel never changes M; not the walk set, which leaves both out), counted by key
  as N is (the compile's unwritten keys). It shows only when M and N are both nonzero (`Checks · 41 unwritten · 5 here`;
  a page with none: `Checks · 41 unwritten`), and never above N (a redraw ahead of its compile shows N). A refused
  compile pushes no unwritten keys (N = 0), so a refused build shows only its refusal (`Checks · 1 refused`), on
  purpose: while a refusal stands the badge's one job is the refusal, though the last good page still walks its lines. N
  changes per compile; M per compile and when the page's drawn lines change (another page, a write's redraw, a reload),
  never per walk step or focus move: the landed line's focus is the walk's place (no `2 of 5`, unlike the Counts row of
  [prose in the Book rulings](../../design/prose-in-the-book-rulings.md), which this replaces). It is the badge's own
  text, in no live region, and adds no press: the strip's `Checks N` opens Checks, whose rows open this page's unwritten
  fields, and `]` reaches the first. **The sheet** (`checks.tsx`, `checksaid.ts`; loka-mgcff.10) stands under three
  headings, each only with something under it. Every row is a sentence that begins with the thing's name, and the name
  is the press; no file, key or schema word is in one. Only where two things listed would read alike, each says its room
  (`an oilskin coat in The Fell Road: weight …`), or its number where the room is the same or there is none (`a rope (2
  of 3)`), or its kind where that is all that differs (`Bell (person)`). `To fix`: a line per Book line whose field
  closed with its typed words unsaved (`<name>: … not saved.` over the words typed, so they can be read when no page
  draws the line any more; loka-hcnlh.178), then what the compile refused, all of one thing's together, then what is not
  confirmed. `Discard` on a line not saved drops its words and turns, in its place, into `Restore` (`discarded.`), until
  the line is next edited or the page reloads. A field left with words it or the compile refused is such a line too
  (`<name>: weight (grams) not saved.`; loka-mgcff.19): the name opens its page at the field, and `Discard` drops the
  words for good. The first words typed for an Add that was refused, or not answered before the page was read anew, are one
  too (`<page>: <button> not saved.`; loka-utsro): the name opens the page, where the same button has them. A refusal of no file is `The world: …`,
  plain text. A description or room line with no word that leads
  to its thing says so (`Attic: No word of its description leads to “iron stove”, so the player cannot press it.`), and
  `Link a word` under it asks which: the line's own words stand there as presses, and the one chosen is linked, one
  write and one Undo (`linkword.tsx`; loka-mgcff.21). No markup is asked for. `Worth a look`: what the compile warns of,
  then what the lint finds (`mix loka.lint <dir> --faults`, run after each good compile and pushed as `lint`;
  `lintsaid.ts`; loka-y2fui), one row each, its names the ways to their pages: a quest, scene or line that can never
  come about first, a finding with no sentence of its own last, in the linter's words. One that asks for words
  names the field by its caption. They stop neither playing nor
  saving, count under `to look at`, and go when a compile is refused or the next lint no longer finds them; a lint that
  could not run is one row (`The world could not be looked over for warnings this time.`). `--faults` leaves out what
  stays in plain `mix loka.lint`: two hints, an item nothing takes out of play (the player may keep it) and a rule that
  writes state and tells nothing (often meant; its page says so, [a room's rules](room.md)), which were two in three of
  the sample worlds' findings and would bury the rest; and a room or an area no way leads to, which the reports name
  below, and know better (the lint would have a jail deleted that only an arrest leads to). Then
  what the reports find to mend (`mend.ts`, in `/story`; loka-mgcff.23), one sentence for each kind that has
  something: rooms the player cannot reach (never one that works from afar: a store, a vault, where a road or an arrest
  leads; nor one open from where a ride, a dive, an arrest or a death brings them), a price above the most the player
  can hold, a money that things cost and nothing gives, an item that sells back for more than it costs, an ending that
  no rule brings or whose every rule waits on something the player cannot get to, and a line that nothing says. It names
  the things rather than counting them; a name opens its page at the price or the line. These come with `/story`, after
  the compile; the badge counts each thing they name under `to look at` once they have, but not while a refusal stands;
  the tables stay on the [command line](../cartridge.md). `Still to write`: a row a thing, its name, then the name of
  each field with words to write (GET `/todo`, asked again per compile), each a press. What the badge counts and the
  list does not hold has a row of its own, so the two never disagree. A row whose line this page draws as a field closes
  every open sheet (on a phone one left open would cover the line; beside the page the pane covers nothing, so it stays)
  and opens that field. Any other opens the thing's page with the cursor in the field, on top of Checks, so Back returns
  to the list; a refusal of a thing as a whole opens its page. A door or lid with no name of its own is called by where
  it is, here and in every list (`the door from Ash Lane to The Shed`, `the lid of a chest`). Only a file Build has no
  page for (one it cannot read, one of no kind, the map's layout) is a plain name, with `Open the file in the code
  editor` under it (loka-mgcff.30). A quest's name, and its journal's words as it begins and once its goal is met, open
  so on the quest's own page; its other lines, which that page may have no box for, on its fields. A line opened so, or
  by `Write both, one after another` (`Write all N, …` past two) at the foot, has a bar at the pane's foot, over a
  phone's keyboard: `1 of 6`, `Next` (`Done` on the last) and `Stop` (loka-hcnlh.184.17). `Next` saves the words typed
  and opens the next line still missing in the place of the last; not saved, it stays, the cursor back in the box. On
  all but the last line, Enter in a box of one line, and Tab in any, do as `Next`, and what is typed at once goes into
  the next line's box. After the last it goes back to Checks. The line's box always has the cursor, on the sheet even
  where the page beside it draws the same line, with any tray left open by the line before shut (loka-mgcff.24). The bar
  outlives a reload, and stands only under the open line's own sheet. With nothing under any heading: `Nothing to
  check.`
- **Keep-my-place notice.** While the replay of the recorded path stands refused, a second strip
  row reads, politely, `Couldn't keep your place: step N, <step>, was refused.` (`step N was
  refused.` when the step has no name), with Build on or off. `<step>` is in words: `go to <room>`,
  `talk to <name>`, else the action and its targets' names (`take Old Bram`), never a ref
  (loka-hcnlh.131). It offers `Discard the rest`, which drops the refused step and every step after it;
  `Back to checkpoint`, only once a checkpoint was replayed (the playtest's page), replays
  the last one; `Start in this room`, only after a Build write, starts over in the room of the
  last write. It goes when the game starts over or a later replay is not refused.
- **Hold** shows on the Build strip (`The page updates when you leave this box` while writes wait under a box's Hold,
  `Updates paused` while they wait under one Cmd-K's `Pause or resume updates` pinned or another window took, a box's
  too or not; nothing while none do; audit F2.6), never in the Book; Cmd-K's `Pause or resume updates` pins one; leaving
  the page releases a Hold it set, and the author server ends any Hold once no page listens to it (a tab killed with no
  word). A Hold that ends while a newer save still compiles waits for that compile, and a build the page already plays
  reloads nothing: a write refused and undone under the Hold brings no reload (loka-mgcff.29).
