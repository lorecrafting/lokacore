# Build: Writing words in place

- **Edit in place.** A click plays. Outside Build, on a fine pointer, a double-click on a line's words (not on a link or
  card in it, nor inside a text field) opens Build's own field on that line (decisions 1 and 5, [builder mode
  §9](../../rnd/in-game-builder-mode-2026-11-19.md); there is one prose editor), in its place, nothing reflowing,
  captioned `Enter saves · Esc cancels` (`Click away to save` where Enter starts a new line); on a coarse pointer
  (touch) two acts a touch target tall, Save and Cancel, stand in that caption's place, and Return still saves a line of
  one line (owner 2026-11-25, paraphrased). The field keeps the line's drawn height; the one caption or acts row under
  it is the only thing that moves the content below. Tab from the name of a room, an item or a person writes it and
  opens the description under it, with what is typed or pasted while the name is saved; if the description does not
  open, that is kept as its draft, listed as not saved, and the cursor goes back to a name that is refused; Esc before
  it opens cancels it, words and all (loka-mgcff.16, loka-mgcff.24). Enter does as Tab in a name still unwritten, on a
  new page or an old one; in a name that is changed it saves and leaves (loka-mgcff.29). It holds the source words
  unbound (slots and `~` as written; a speaker-joined line only its quoted words). A description or a speech written in
  a JSON file keeps its paragraphs (owner, 2026-12-22,
  [record](../../decisions/owner-decision-build-redesign-answers-2026-12-22.md)): Enter starts a new line, leaving the
  field saves, its breaks are kept but for those at the ends and past one blank line, and it grows with its words. A
  press on any paragraph opens them all in the first one's place; where its line cannot be told (the pressed or the
  first paragraph has another line's words, or the description says one twice) none opens there, and the room's,
  person's or item's `Description` field writes it. Every other line, unless it holds a break already, is one line,
  soft-wrapped: Enter or leaving the field saves, and a pasted break or tab is a space. In both Esc cancels and returns
  focus to the line, unchanged words write nothing, an empty field stays open saying `Nothing is written here now.` over
  `Leave it unwritten` and `Put the words back` (the note stands in the caption's place), until words are typed again.
  While the author server is stopped, the news line and the field say so, with the command that starts it
  (`bin/author.sh` and the world's folder, where the server named one: [author preview](../cartridge.md#author-preview))
  as text to copy, and the field offers `Try again`. Where nothing answers at all (the whole of `bin/author.sh` stopped,
  or a phone that lost its network) they say only that the server did not answer, with the same command in case it has
  stopped. What is typed is kept by line until it is saved or cancelled (loka-hcnlh.178): a refused or unsent save, a
  tap on another line, a sheet and a reload (on web, for the browser session) lose none of it, and opening the line
  again shows it. A save, Esc, Cancel, Take theirs, the `Discard` on its row in Checks, or the line's own words, typed
  back or found in the file on the next message from the author server, clear it. If the line's words have changed
  since, opening it asks Changed on disk's question. Typed words, a sheet's too, belong to their world (its
  `cartridge.json` id): a switch neither clears them nor shows or writes them in the other world, and opening the world
  again shows them.
- **What is typed after a press is kept.** A press that makes or opens a new page with a box to write in keeps what is
  typed or pasted from that press on (`build/ahead.ts` `typeNew`; loka-mgcff.29): it goes, in order, into the page's
  first box, where the cursor then is: a room's, person's, item's or quest's name, a rule's text, a cutscene's Page 1, a
  new line's words. Enter or Tab after some words goes on to the page's next line to write in, which opens if it is
  closed. Where there is none (a rule, a quest, a cutscene of one page, the last line of Checks' walk) the words are
  saved and the cursor leaves the box: what is typed next goes nowhere, and never into the box just left. A new thing's
  page stands until a compile has it, so what the page hears in between never takes the cursor out of it, and a line of
  words stays open while its box has the cursor or words not saved. In a box of paragraphs Enter is a new line and only
  Tab goes on. Before the first letter Enter and Space write nothing; Escape stops it, the words typed so far kept for
  that box. A press made while the box it left is still being written waits for that write. So does everything added to
  a page with words to write in it, wherever it is added (a step of a rule, a behaviour or a quest's ending, a
  cutscene's page, an answer, a line of a list, a part from `Add to it`): what is typed is for its first box of words,
  whose folds open, and what has none leaves the cursor be (`build/newstep.ts` `setNew`; loka-mgcff.36). A new
  transport's page opens at its guess instead. Words left by a press elsewhere before their box is drawn are put in it
  once it is, and saved, with no reload before that; the cursor stays where the author went, and neither the words put
  in nor a page drawn again moves the caret, a number's too, or what is selected (`build/hold.ts` `redrawn`;
  loka-mgcff.32, .33, .37). A box pressed as its own save is answered is not made anew until the cursor is in it
  (`build/formwrite.ts` `still`; loka-mgcff.34). If the page is refused, what is typed is still taken until a pause, and
  the words come back, the cursor after them, at the next press of the same button. The same button pressed again before
  the first one's box has its words makes nothing and says so, and what is typed next goes in that box too; a
  double-tap, nothing typed between, says nothing. A page read anew before what was added has its answer, or once that
  is refused, has the words in the box where it would stand: at once if it was made, else when the same thing is added
  again, and until then in Checks as not saved (a line of `cartridge.json` in Checks alone; `build/ahead.ts` `keptFor`; loka-kl6f7).
  Words kept so from two Adds are joined, a space between. If another program made a line there meanwhile, its box asks as
  under Changed on disk. Where the first box is not known before the answer (a new person or
  conversation, a cutscene's `Add a page`), the words wait for the same button on the same page instead, and in Checks,
  over a page read anew too (`formwrite.ts` `unmade`; loka-utsro). Where a new thing's file was named already and never
  made, Checks says its first field not saved, and the thing added again has the words in its box. What is typed next
  stands after the kept words, a space between. Words for an Add on the page of a thing go with it when it is deleted or its
  New is undone, which only its file being gone says: one that cannot be read, or is half written, keeps them, and so
  does one only moved back by Undo of a Move to area, the page read anew since or not (`undos.ts` `moves`; loka-5vqgw). A
  name typed for a New (a behaviour, a world, a room on an empty side, a beat's number) stands in its box over a page
  read anew (`drafts`).
- **Closing the tab asks first while words are not saved** (`build/linedraft.ts` `asksFirst`; loka-skkwo). Kept words go
  with the tab, so the browser's own question comes while something typed is not in the file or is still being sent: in a
  field or a Book line, for an Add, in something begun and not yet written (a pick in it too), a part's or a beat's title
  until its Rename, or a name for a New with the cursor in its box. It does not come for a name left for another box, for
  words kept for another world, for an emptied box, for what is typed in a search, nor as Build reloads the
  page itself (a compile, a switch of world). The browser does not tell its own reload from a close: it asks then too,
  though nothing would be lost.
- **A press behind a save waits for it.** A button pressed while the box it left is being saved is done after that save
  (`build/roomedit.tsx` `run`; loka-mgcff.29). If the save is refused, or nothing answers, the button is not done, and
  says so beside itself: `What was pressed after it was not done. Press it again.` A second button pressed meanwhile is
  told to wait. What this page wrote since it was drawn counts as the newest version of the file (`build/latest.ts`), so
  a press before the compile is not refused for it. A change from anywhere else (another tab, an editor) is still
  refused as changed on disk, and so is a button that would write back a list drawn before words just typed in it.
- **In-place field** ([builder mode §4](../../rnd/in-game-builder-mode-2026-11-19.md);
  the unwritten look is owner ruling 9 in its §10). In Build a line that draws one description
  whole is a button named `<words>, edit` (`Unwritten <field>, edit` when unwritten; either adds
  `, unconfirmed`); a link in it keeps its own press, and Enter or Space on the focused line opens
  it. A **tap** (not a double-click) opens the field on that line, nothing reflowing, with Edit in
  place's caption under it. What it holds, save, Esc, Empty and the 409 notice with its two
  buttons are Edit in place's and Changed on disk's. Unwritten lines never show `~`
  (ruling 9): an unwritten line is a blank ruled line of its own height with its field name
  (`description`) on it; its field opens empty with the hint `Unwritten: <field>`, and leaving it
  empty keeps `~`. A line only a screen reader reads (a live copy) is never a field. A line the
  last compile refused carries Confirming's unconfirmed mark.
- **Confirming.** The new words show at once; nothing marks the line while the compile runs. A
  refused compile marks the line unconfirmed (accessible name adds `unconfirmed`) until a good
  compile.
- **Changed on disk (409).** The field keeps the draft; under it: `Changed on disk since you opened it.`, their words,
  and Keep mine (writes the draft over their line, found again) or Take theirs; only Open source when their line is not
  found exactly once. It opens unasked when a pushed change alters the field's line. A typed box on a page of Build's
  asks the same once it is left (`theirs.tsx`), whatever changed its words since it was drawn: another program, or Build
  open at another address, as on a phone. Until it is answered nothing is written and the words stay in the box, over a
  reload too; the box's own last save is not asked about. A cutscene's pages ask it too, each found by its place when
  its words changed. Words such a box could not save, once it is left, are said under it: `Not saved.`, with `Save` and
  `Discard` (loka-mgcff.32). So are words still being saved when the page is read anew, as that may cut the save off;
  those saved after all are not, whether or not a page draws their box (`build/formwrite.ts` `sends`, `build/landed.ts`),
  and of two saves of one field cut off, the first is not asked about (loka-kl6f7). A fact's value and a length are kept
  the same way, as do an ending and a place's name, which ask the same when they changed elsewhere (`build/trigger.tsx`,
  `build/world.tsx` `field`); a key typed for its Add stands in its box again, to be added (`unsent`; loka-utsro). An
  ending that was refused has `Not saved.` under it too. In a cutscene another quest picked drops it; in a rule it stays
  under the next quest. A row of Checks for words not saved opens the page with the field drawn, or its Add open where
  the file has not that part yet (`build/lintsaid.ts` `openLeft`; loka-utsro). Words refused because their file changed
  elsewhere ask Keep mine or Take theirs in the box typed in, once the page has read that change, never `Save`, which
  would write over it unasked (loka-mgcff.37). A field open on two pages, a thing's own and its Build page, has one
  draft: each shows it and asks the same.
- **Behind the compile** (a Checks row naming a line this page does not draw, whose words `/open`
  no longer finds, a 404: the page was drawn before the last compile). Under that row, in a row of
  its own (the No-field note's look and timing), read politely: `Changed since the last compile:
this page is behind the cartridge.` Nothing opens.
- **No field.** A double-click on a line that is not words, or on words two keys draw alike (either key's field would
  write the other's line), opens nothing; a note under it, in a row of its own (the lines below move down by its height
  while it shows and back when it goes, with no motion; a note never covers a line, loka-wfrgk.39), until the next click
  or key, read politely: `A choice's words are edited in the scene card. Alt-click opens the scene.`, `The engine writes
this line.`, else `Not a line of words. Alt-click opens its source.` While the author server has another world open
  than the page shows (one that does not compile keeps the page before it), the note says so, and nothing is read or
  written.
- **Walk keys** (Build, a hardware keyboard; [builder mode §5](../../rnd/in-game-builder-mode-2026-11-19.md)).
  `]` and `[` walk the page's unwritten lines (wrapping), `}` and `{` every line Build draws as a
  field but a choice's label (a person's or item's title is its pencil's); the landed line scrolls into view and
  takes focus, and Enter or Space opens its field. The jump never leaves the page; elsewhere is the
  Checks sheet's still-to-write rows. No key fires in a text field (the say field too) or with a
  modifier.
- **Undo.** No key undoes a write: Build's Undo and Project's `Recent changes` do. Cmd-Z (Ctrl-Z) presses the strip's
  Undo while it shows (ruling 7); with no Undo showing it does nothing. Inside a field it is the field's own undo. A
  typed field left while another typed field saves is written after it; any other press meanwhile is refused and says so
  (loka-mgcff.14). A write of what the file already holds is no write: no Undo, no compile. `Recent changes` lists the
  journal newest first, each row `HH:MM · <name>: <what>` (loka-hcnlh.131, audit F11.3): the name of the thing its file
  defines (else the file's key in words; a row deleted from a list file, that row's key in words), then `<fields>
changed` for a sheet's write (the fields its ops touch, as the journal records them), else `new`, `deleted`, `moved`,
  `undone`, `changed outside` or `changed`. Never a path.
- **Unwritten links.** In Build a link whose words are unwritten draws as an unwritten line
  does (_In-place field_): a blank ruled line with the caption `name`, never `~`, named
  `Unwritten name, open`. It keeps its own press. Out of Build such a link draws the same blank
  captioned line, named `Unwritten name, open`, and still plays: never `~`, never a key (F5.1, ruling 9).
- **Unwritten words.** No Book line ever shows `~` (owner 2026-12-10): wherever the owner's `~`
  stands as a word of its own (a whole line, or a word in one, such as a refusal's cause), the Book's
  line draws a short ruled gap in its place, named `unwritten`, in play and in Build alike.
