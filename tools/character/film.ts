/** Films the walker on an empty floor: npx tsx tools/character/film.ts OUT_FOLDER [frames per second] [from second] [to second] [zoom]. Needs ffmpeg for the clip. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const out = process.argv[2] ?? 'film', fps = +(process.argv[3] ?? 15), from = +(process.argv[4] ?? 0), to = +(process.argv[5] ?? 99), zoom = +(process.argv[6] ?? 1); mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 4187 }, logLevel: 'warn' }); await server.listen();
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), page = await browser.newPage({ viewport: { width: 960, height: 480 } });
page.on('pageerror', (e) => console.error(e.message)); page.on('console', (m) => { if (m.type() === 'error') console.error(m.text()); });
await page.goto(`${server.resolvedUrls!.local[0]}tools/character/stage/index.html`); await page.waitForFunction(() => window.stage); await page.evaluate(() => window.stage.ready()); await page.evaluate((k) => window.stage.zoom(k), zoom);
const n = Math.round((Math.min(to, await page.evaluate(() => window.stage.length)) - from) * fps);
for (let i = 0; i < n; i++) writeFileSync(`${out}/${String(i).padStart(4, '0')}.jpg`, Buffer.from((await page.evaluate((t) => window.stage.show(t), from + i / fps)).split(',')[1], 'base64'));
await browser.close(); await server.close();
try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', `${out}/%04d.jpg`, '-pix_fmt', 'yuv420p', `${out}/film.mp4`]); } catch (e) { console.error('No clip made:', (e as Error).message); }
console.log(`${n} frames in ${out}`); process.exit(0);
