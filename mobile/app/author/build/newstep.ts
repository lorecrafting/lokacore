// A new step's words: what is typed from the press on is for its box (roomedit.tsx `runNew`).
import { fieldName, id, nameStep, sent, unaim, type At, type Ops, type Step } from './formwrite.ts';
import { reveal } from './reveal.ts';
import { runNew } from './roomedit.tsx';

/** Writes `o`, which adds a step to `at`, the cursor then in its box at `path`. */
export const newStep = (at: At, path: Step[], o: Ops) =>
  runNew(
    async () => {
      const why = await sent(at, o);
      if (why !== undefined) return why;
      const list = id(at, o[0]!.path);
      reveal(list, false);
      unaim(list);
      nameStep(at.file, path);
    },
    at.undo ?? fieldName(at, o[0]!.path),
  );
