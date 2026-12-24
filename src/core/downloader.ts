/** Runs the downloads away from the page, so they carry on while the page is busy building. */
import { Downloads } from './download';

const me = self as unknown as { onmessage: (e: MessageEvent<{ urls: string[]; first: boolean }>) => void; postMessage: (m: unknown, move?: Transferable[]) => void };
const all = new Downloads((g) => me.postMessage(g, g.data ? [g.data] : []));
me.onmessage = ({ data }) => all.add(data.urls, data.first);
me.postMessage('ready');
