/** Captures every fixed view into shots/. */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { layouts } from '../src/core/layout';

const server = await preview({ preview: { port: 4179 } }), url = server.resolvedUrls!.local[0];
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
mkdirSync('shots', { recursive: true });
const only = process.argv.slice(2), names = Object.keys(layouts.real.views).filter((n) => !only.length || only.some((o) => n.includes(o)));
let errors = 0;
async function worker() {
const page = await browser.newPage({ viewport: { width: 1440, height: 800 } });
// Changing the hour redraws every reflection, which can take minutes without a graphics chip.
page.setDefaultTimeout(300000);
page.on('pageerror', (e) => { errors++; console.error(e.message); }); page.on('console', (m) => { if (m.type() === 'error') { errors++; console.error(m.text()); } });
// The world is loaded once and the camera moved from view to view.
if (names.length) { await page.goto(`${url}?shot=${names[0]}`); await page.waitForFunction(() => window.__sda?.ready(), null, { timeout: 600000 }); }
for (let name = names.shift(); name; name = names.shift()) {
  const v = layouts.real.views[name]; await page.evaluate(([at, yaw, pitch, hour, fov]) => window.__sda.view(at as number[], yaw as number, pitch as number, hour as number, fov as number), [v.at, v.yaw, v.pitch, v.hour ?? 10.5, v.fov ?? 70] as const); await page.waitForTimeout(300);
  await page.screenshot({ path: `shots/${name}.png` });
  const s = await page.evaluate(() => window.__sda.stats()); console.log(`${name}: ${s.calls} draw calls, ${s.triangles.toLocaleString('en')} triangles`);
}
await page.close();
}
// Drawing without a graphics chip already uses every core, so a second page only helps for long lists.
await Promise.all(names.length > 8 ? [worker(), worker()] : [worker()]);
await browser.close(); await server.close(); process.exit(errors ? 1 : 0);
