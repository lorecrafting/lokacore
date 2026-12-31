# Build: Conversations

A conversation (`conversation.tsx`, `choices.tsx`) is read and written as a script, on a page of its own, `Talking to
<person>` (loka-99hwt), which `N conversations` in the person's sentence opens; `Add conversation` at its end. A line is
one dialogue; a conversation is its opening line and the lines its answers lead to (`kernel/ts/play/script.ts`, over the
engine's own order).

- **The list.** One row per conversation, in the order the engine tries them, under `The first that fits is used.` when
  there are more: its first words (at most 60 letters, cut at a word; `unwritten line`), after what opens it when that
  is not a talk (`opens on the word “ale”`, `always opens first`, `nothing opens it`). `N conversations` in the person's
  sentence counts these. One line stands open at a time, kept over a reload; a person's only conversation opens by
  itself. The conversation of the open line shows its other lines set in under the first, each after `after “<the answer
  that leads to it>”`; a line two conversations lead to is drawn under the first.
- **A line open reads as the talk** (`talkpage.tsx`, `talksaid.ts`, the shared parts in `quiet.tsx`; loka-mgcff.5): the
  words the player presses to open it, where a press offers it (not where a word or an answer opens it), what
  they say, then each answer in the player's order (`order`, then key). A press on an answer plays it: its reply, set
  in, and one dim line for what it does, part by part, ending with where it leads (`It can be picked once. What happens:
  add 1 to Reputation. Then back to the answers.`). One is played at a time; `Show every answer` plays them all, `One
  answer at a time` ends that. A test's failed reply stands under `If failed:`, and all an answer does only once its
  test is passed says so (`If passed, it cannot be picked again.`). Each of the words, and the line for what it does,
  has its pencil in the margin: words turn into their box; in the line each value opens its field, or the ways it may
  lead, one at a time. Words still unwritten stand as their boxes, their answer played and its values ready to press.
  Where an answer has no link the line says what play does: the talk ends after a quest's answer, a story point, or a
  line's only answer. A line that extends another keeps its plain form, as its own file has only what it changes.
- **Under what an answer does**, while it is being changed: `＋ Add to it`, the parts the compiler takes for it by name,
  in the order a page says them (`Only if`, `Only once`, `Test`, `Starts a quest`; a part the compiler asks at play is
  revealed empty, never written, by its pick), and `Everything else`: its place in the list, `Flow` and `Remove answer`,
  which says why it refuses a line's last answer or its riddle's.
- **Checks**' row for a talk with no words to press opens its line with the cursor in their box (loka-okt2r), as does the
  row for words left there not saved. A box already on the page keeps what is typed in it. One held in an area's file opens
  that file; a `.scene`'s opens the `Talking to …` page, which has a link to its file. Left empty, the game offers it by its own `action.talk`;
  once written, it is a press of its own beside the others.
- **Under the answers**, `Add answer`, then when the conversation opens (`It opens when the player talks to them,
  whenever they like.`, `It opens on the word “ale”, only if …`), the quest it settles and that it is a riddle, with a
  pencil; a line only an answer opens says its condition alone. `Everything else` has how it opens, words to press that are written where no press offers them, and `All
  settings` (its `def:` sheet, with the foot, which draws every field of the line and its answers as a form). One held
  in an area's file has `All settings` alone, which opens that file.
- **Words** are in the Book's face, in a box as tall as they are. Leaving it saves. Enter starts a new line and a blank
  line parts two paragraphs, kept as typed (owner, 2026-12-22, paraphrased: yes, paragraph breaks), but none at the ends
  and never more than one blank line. An answer's own words are one line: Enter saves them, and a pasted break is a
  space.
- **Where it leads**: this conversation's other lines by their first words, `A new line`, `Back to the answers` where an
  answer can (the last compiled story says), `The end`, and `Another conversation…`, a search. With a test, `On a failed
  test, goes to` too. The one it has is marked; `Show that line` opens it. `A new line` makes a dialogue of the same
  speaker and roles that only this answer opens (`entry: false`) and leads to it, one Undo, and leaves it open; refused,
  the line it was pressed on stays open. A way the compiler refuses says why and sends nothing.
- **Add answer** writes a least answer under a free key (`answer_N`). In a quest's conversation an answer's key is the
  ending it settles the quest with, so there it is typed (`Ending`): a refused key shows why and stays typed.
  The new answer comes into sight with the cursor in its words; it stands where the game will list it, which is by
  `Place in the list`, then by key.
- **Gate.** Every write is checked against the compiler's dialogue rules first: one that would add a refusal is not
  sent, and says why. A write the rules cannot judge goes to the server. A condition whose module the world has not
  turned on turns it on, in the same Undo.
- **`Conversation`**, under the person's `＋ Add to it`, makes `dialogue_N` spoken by the person and leaves it open
  there. In a world without conversations it also turns them on and says so once, `Turned on conversations for this
  world.`
- **`Shop`**, there too. A person with none gets one, all of it one Undo: it turns commerce on, makes a pool when the
  world has none a shop can be paid in, once the author has typed its name in `money name` (asked before anything is
  written: its key is the only name a pool has), and an item when the person holds none, then offers that item at 1.
  What the shop is paid in offers only what its keeper has that does not refill. A person that extends another opens at
  `Add…` instead (the shop may be the parent's).
- Not here: `Preview as…` on this page, ordering conversations by hand (the owner: not now), a `.scene`'s lines
  (*Rows*).
- **On the Book's page** ([builder mode §4.6](../../rnd/in-game-builder-mode-2026-11-19.md)).
  In Build, a waiting talk on the Book page gains three things; outside Build it draws as without them.
  - **Words.** The talk's prompt and each choice label edit in place, as a description does. A JSON
    label saves through its line (`/line`, then `/edit`); a `.scene` label through one `/restructure`
    reword of its `- ` line (decision 11: `/set` takes no label). A label whose key repeats in the
    scene, or whose source is gone, opens no field; a label changed on disk shows the
    changed-on-disk notice with their words, or `Open source` when the choice is gone.
  - **The icon row.** Under each choice label, inside its card, one row: `✎ words`, `◇ when`,
    `↦ does`, `→ goes`. An icon is lit when the choice has that field, dim when it does not; words
    is always lit. words turns the label into its field in place (the row goes while it is open).
    when, does and goes open that answer on the person's own page. A `.scene` choice has words only.
  - **The card still plays.** A tap on the card plays the choice; the label takes no press of its
    own, and neither an icon nor the open field is the card's press.
  - **The header line.** Under the person's title, while their talk waits: `Offered when: <the
    policy in words, or always> · repeats` with `⚙→`, which opens the line on the person's own page; then
    `＋ Add answer` (JSON: the same; `.scene`: a least choice after the last top-level
    choice's block) and, for a `.scene`, `＋ Add line` (new words after the last line before the
    first choice). A refused add shows its reason.
  - **The reading page stays first.** Nothing here covers or reorders the conversation's lines:
    the header sits between the title and the first line, and the icon row inside its own card.
  - Not here: an authored label key (not `choices.<key>.label`) gets no row; `repeats` is constant.
