/** Saves the picture that holds every sign, flat and to scale, as shots/signs.png. For checking lettering. */
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({ preview: { port: 4181 } }), browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message)); page.on('console', (m) => { if (m.type() === 'error') console.error(m.text()); });
await page.goto(`${server.resolvedUrls!.local[0]}?shot=01-start`); await page.waitForFunction(() => window.__sda?.stats().calls > 0, null, { timeout: 60000 }); await page.evaluate(() => window.__sda.ready());
const url = await page.evaluate(() => window.__sda.signs()!.toDataURL('image/png'));
writeFileSync('shots/signs.png', Buffer.from(url.split(',')[1], 'base64')); await browser.close(); await server.close(); process.exit(0);
