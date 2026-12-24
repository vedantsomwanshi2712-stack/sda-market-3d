/** Notes when each part of the start was finished, in seconds after the page opened, so a slow start can be traced on the machine it happens on. */
import { progress } from './files';

let hid = 0; const hide = () => { if (document.hidden) hid ||= performance.now() / 1000; }; document.addEventListener('visibilitychange', hide); hide();
const stamps: [string, number][] = [];
export const stamp = (name: string) => { stamps.push([name, performance.now() / 1000]); };
/** The parts that are done so far. */ export const done = () => stamps.map(([n]) => n);

/** Lets the page catch up for a moment. A message is used because a timer is held back to once a second when the page is opened in a tab behind. */
export const breathe = () => new Promise<void>((done) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); done(); }; c.port2.postMessage(0); });

/** Waits for the next picture, so work done while someone is walking is spread over many of them. */
export const turn = () => new Promise<void>((done) => { const t = setTimeout(done, 100); requestAnimationFrame(() => { clearTimeout(t); setTimeout(done); }); });

/** The notes as lines of text, with how much was fetched over the network and when the last of it arrived. */
export function startReport(ready: number): string {
  const all: [string, number][] = [...stamps]; if (progress.files) all.push([`downloads (${(progress.bytes / 1e6).toFixed(1)} MB)`, progress.last]);
  if (hid) all.push(['(the tab was hidden)', hid]);
  return [...all].sort((a, b) => a[1] - b[1]).map(([name, at]) => `   ${name.padEnd(22)} ${at.toFixed(1)} s`).join('\n');
}
