# Author mode (dev only)

The `?dev=1` dev-cartridge page only ([author preview](../cartridge.md#author-preview)); no player rule of [the Book](../book-ui.md) changes,
and nothing here is drawn by a component in `mobile/app/book/`: it is laid over the Book from `mobile/app/author/`, with
its words there too. The one exception is the author seam (owner ruling 2, [builder mode
§9](../../rnd/in-game-builder-mode-2026-11-19.md)): `book/Text.tsx` exports `authorSeam`, whose hook the author preview
alone sets, to see each Book line and add to that line's own text element (never a wrapper), and to draw around the
footer's small map (`aroundMap`: *The ways out*). Unset, every line and the footer render exactly as without it; a
release build holds none of the code that sets it, and the plain dev preview never sets it. No other Book file names the
seam or imports author code (lint `mobile-book-author-seam`). Looks: [author-mode
marks](../../BOOK-UI-COMPONENTS.md#component-catalogue); reasons and limits: [prose in the Book
rulings](../../design/prose-in-the-book-rulings.md). Build's own words and their rules: [builder
words](../../design/builder-words.md). A name in italics in these files is a bullet in one of them.

## Pages

One file per part, so two changes rarely meet in one file. To find a bullet named in italics, search this folder.

- [The strip](strip.md)
- [Sheets, pages and the pane](pages.md)
- [The quiet page](quiet-page.md)
- [Writing words in place](writing.md)
- [A room](room.md)
- [People and items](people-items.md)
- [Conversations](conversations.md)
- [Quests, cutscenes, rules and the rest](quests-rules.md)
- [Project, Story, Facts and World settings](project.md)
- [The map](map.md)
- [Playtest and Flow walk](playtest.md)
- [The sentence](sentence.md)
- [The plain form](plain-form.md)
- [Keys](keys.md)
- [What Build reaches](reach.md)
