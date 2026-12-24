/** Does the simplifying away from the page, so several processor cores can share it. The work itself is in lean.ts. */
import { lean, leanReady, plain, type Lean } from './lean';

export type Job = { id: number; part: { pos: Float32Array; nor: Float32Array; uv: Float32Array; col: Float32Array; grime: Float32Array; idx: Uint32Array }; light: Uint8Array; levels?: number } | { id: number; loose: Float32Array; stray: number };
export type Shaped = Lean[] | { pos: Float32Array; idx: Uint32Array };

const work = self as unknown as { onmessage: (e: MessageEvent<Job>) => void; postMessage: (m: unknown, move: Transferable[]) => void };
work.onmessage = async ({ data: j }) => {
  try {
    await leanReady; const done: Shaped = 'loose' in j ? plain(j.loose, j.stray) : lean(j.part, j.light, j.levels);
    work.postMessage({ id: j.id, done }, [...new Set((Array.isArray(done) ? done : [done]).flatMap((l) => Object.values(l).map((a) => a.buffer as ArrayBuffer)))]);
  } catch (e) { work.postMessage({ id: j.id, wrong: String(e) }, []); }
};
