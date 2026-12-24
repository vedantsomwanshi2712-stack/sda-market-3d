/** Says plainly what went wrong at the start, with what is needed to fix it, so a screenshot is enough. */
import { graphics, light, reopen } from '../core/power';

declare const __MADE__: string;
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
let failed = false;

function show(title: string, what: string, where: string) {
  const box = $('#trouble'); box.hidden = false; box.querySelector('b')!.textContent = title;
  box.querySelector('pre')!.textContent = [what, where && `Stopped at: ${where}`, `Browser: ${navigator.userAgent}`, `Graphics: ${graphics?.name ?? 'none'}, screen ${innerWidth} x ${innerHeight}`, `Version: ${__MADE__}${light ? ', lighter' : ''}, ${Math.round(performance.now() / 1000)} s after opening`].filter(Boolean).join('\n');
  box.querySelector<HTMLElement>('.lighter')!.hidden = light;
}
/** The start can't go on. */
export function trouble(what: string, where = '') { if (failed) return; failed = true; $('#panel').hidden = false; $('#go').hidden = true; show('This did not load. Please send a screenshot of this to whoever shared the link.', what, where); }

/** Shows how far the start is and speaks up when nothing has moved for a while. Answers with a way to stop watching. */
export function watch(where: () => string, tell: (text: string) => void): () => void {
  let was = '', since = performance.now(), seen = since;
  const t = setInterval(() => {
    const now = where(), at = performance.now(); if (failed) { clearInterval(t); return; } tell(now);
    // A page that was busy is not stuck.
    if (now !== was || at - seen > 5000) { was = now; since = at; if (!$('#trouble').hidden) $('#trouble').hidden = true; } seen = at;
    if (at - since > 30000 && $('#trouble').hidden) show('This is taking long. You can keep waiting, or try the lighter version.', 'Still working.', now);
  }, 250);
  return () => { clearInterval(t); if (!failed) $('#trouble').hidden = true; };
}
$('#trouble .again').addEventListener('click', () => location.reload());
$('#trouble .lighter').addEventListener('click', () => reopen('light'));
