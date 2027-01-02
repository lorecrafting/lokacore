# Book design references

Two owner-approved HTML mocks. Open them in a browser; they load Google Fonts and html2canvas
from a CDN, their prose is placeholder and their rules are not the engine's.

- [chapter-one-playable.html](ui-exploration/chapter-one-playable.html): the base. The live Book's values are its `.ph` page with every effect off ([design foundation decision](../decisions/owner-decision-design-foundation-2026-10-07.md)); restored 2026-10-07 from its [published artifact](https://claude.ai/artifact/7jbp2SbLek8SNimVYzQcVk).
- [room-view.html](room-view/room-view.html): the style reference (the 2026-09-24 direction; same palette and type, it differs only in effects).

Effects and audio, planned 2026-10-31 and layered onto the base in batches:
[effects and sound plan](effects-and-sound-plan.md), its [playable samples](ui-exploration/effects-samples.html),
the [audio listening list](audio-listening-list.md) and [other placeholder candidates](placeholder-audio-candidates.md).

"Effects off": the mock's Effects panel and its "Archive, not in v1" group (paper grain and edges,
ink shadows, lamp glow, moon palette, drop capitals) are not adopted; the page curl and paper
sound are. Each effect waits for its own owner decision.

Round ink action buttons for the combat hotbar (loka-x6t.131): the [Inked icon style guide](icon-style-guide.md) (the owner's pick, 2026-11-05; grid, tokens, states, recipe for every future icon) from the [exploration](https://github.com/lorecrafting/lokacore/blob/61254feec2c559c4bd800b72a72abced275bb476/docs/design/ink-buttons-exploration.md), drawn in Storybook `Docs/Ink buttons`.

The editor's chrome (dev only, never the Book): [editor chrome rulings](editor-chrome-rulings.md); its left-column map and Story list: [map and story rulings](editor-map-and-story-rulings.md); scene structure in the Scene text card: [scene structure rulings](scene-structure-rulings.md); story tooling (consequence preview, step debugger, checkpoint re-runs, story lints) assessed against what the compile gives: [story tooling](story-tooling.md). The in-game builder's own labels and their terms: [builder words](builder-words.md); the first-use UX audit of Build (2026-12-02): [builder UX audit](builder-ux-audit-2026-12-02.md); its taste audit and three redesign directions (2026-12-22): [builder taste audit](builder-taste-audit-2026-12-22.md); the direction the owner picked, as built: [Book UI, author mode](../system/build/README.md); where its page and its one pane stand, and why (2026-12-22): [Build's frame](builder-frame-2026-12-22.md); its quiet redesign (2026-12-24, Beads `loka-mgcff`), a [mock-up to press](build-quiet.html).

Rules: [component catalogue](../BOOK-UI-COMPONENTS.md). Values: [tokens](../../mobile/app/book/tokens.ts).
Behaviour: [Book UI](../system/book-ui.md). Earlier explorations and the foundation audit: [archive](../archive/README.md).

Approved, its first slice built: [a save survives an app update](save-across-updates-2026-12-31.md) (loka-tf2yw.22).

Approved: [one spare copy of the save a day](spare-copy-2026-12-31.md) (loka-zdq12.10, loka-oehox), built as [save](../system/save.md#the-spare-copy) says.

Combat and skills: [the combat round](combat-round-2026-12-31.md), its [fight page](fight-page-2027-01-01.md), [the skill trees](skill-trees-2026-12-31.md) and [combinations and actions](combinations-2027-01-01.md), which adds the actions open to everyone (loka-3vv5d). Its first step, as content in the showcase: [a village and a ruin without a fight](trees-step-1-2027-01-01.md) (loka-3vv5d.1).

Proposed: [coming back, after death, the hour, and a plan](coming-back-2027-01-01.md) (loka-x6t.46, loka-dsq9y.3, .4, .6).
