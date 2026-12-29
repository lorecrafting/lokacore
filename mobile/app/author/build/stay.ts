// Keeps the page in sight over a compile's reload (docs/system/book-ui.md#author-mode, Build strip): the Book takes a second
// or two to open its save, and the window stood empty until then. The page that goes leaves its picture; the script in
// public/index.html shows it over the new page, which `drawn` takes away.
const STAY = 'loka-stay';
/** The picture shown now, if any, as public/index.html left it. */
type Shown = { kept: object; drop: () => void };
const shown = () => (globalThis as { loka_stay?: Shown }).loka_stay;

/** Markup of the page, with what a field holds and how far a list is scrolled, which markup does not say. */
function picture() {
  const copy = document.body.cloneNode(true) as HTMLElement;
  const all = copy.querySelectorAll<HTMLElement>('*');
  document.body.querySelectorAll<HTMLElement>('*').forEach((el, i) => {
    const to = all[i]!;
    if (el.scrollTop || el.scrollLeft) to.dataset.stay = `${el.scrollTop} ${el.scrollLeft}`;
    if (el instanceof HTMLInputElement) to.setAttribute('value', el.value);
    if (el instanceof HTMLTextAreaElement) to.textContent = el.value;
  });
  // react-native-web's rules are in the sheet, not in its markup
  const rules = [...document.styleSheets].flatMap((s) => [...s.cssRules].map((r) => r.cssText));
  const face = (r: string) => r.startsWith('@font-face'); // read from the document alone, not a shadow root
  return {
    html: new XMLSerializer().serializeToString(copy),
    css: rules.filter((r) => !face(r)).join('\n'),
    fonts: rules.filter(face).join('\n'),
    vars: document.documentElement.style.cssText,
  };
}
function leave() {
  try {
    // a second compile's reload, before this page was drawn: what is seen is still the picture
    const kept = { ...(shown()?.kept ?? picture()), at: Date.now(), url: location.href };
    sessionStorage.setItem(STAY, JSON.stringify(kept));
  } catch {} // no room for it: the window is empty for a moment, as any reload's
}
/** Leaves a picture whenever the page goes; the returned function stops. */
export function stay() {
  const page = globalThis as unknown as Partial<Window>; // a node test has no window
  page.addEventListener?.('pagehide', leave);
  return () => page.removeEventListener?.('pagehide', leave);
}
const QUIET = 200; // ms: the pencils come with /story, a moment after the page
/** The Book has its game: the picture goes once the page under it has stopped changing, and is read (sheet.tsx `waits`). */
export function drawn() {
  if (!shown()) return;
  let due: ReturnType<typeof setTimeout>;
  const again = () => {
    clearTimeout(due);
    due = setTimeout(() => {
      if (document.querySelector('[data-testid=loka-loading]')) return; // its next change asks again
      still.disconnect();
      shown()?.drop();
    }, QUIET);
  };
  const still = new MutationObserver(again);
  const root = document.getElementById('root')!;
  still.observe(root, { childList: true, subtree: true, characterData: true });
  again();
}
