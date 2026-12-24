import test from 'node:test';
import assert from 'node:assert/strict';
import { MOST, Pace } from '../src/core/pace';

/** Walks for a while on a machine whose picture time depends on the level. */
const walk = (p: Pace, seconds: number, ms: (level: number) => number) => { const seen: number[] = []; for (let t = 0; t < seconds;) { const dt = ms(p.level) / 1000; t += dt; if (p.feed(dt)) seen.push(p.level); } return seen; };

test('a fast laptop keeps the full look', () => { const p = new Pace(); walk(p, 60, () => 16.7); assert.equal(p.level, 0); });
test('one slow moment changes nothing', () => { const p = new Pace(); walk(p, 10, () => 16.7); p.feed(0.3); p.feed(0.1); walk(p, 20, () => 16.7); assert.equal(p.level, 0); });
test('a slow laptop settles where walking is smooth, and stays there', () => {
  const p = new Pace(), cost = (l: number) => Math.max(16.7, 40 - l * 8); walk(p, 30, cost); assert.equal(p.level, 3); assert.deepEqual(walk(p, 120, cost), []);
});
test('a very slow laptop goes to the end and no further', () => { const p = new Pace(); walk(p, 60, (l) => 200 - l * 25); assert.equal(p.level, MOST); });
test('a browser held at 30 pictures a second gets its look back', () => { const p = new Pace(); walk(p, 20, () => 33.3); assert.equal(p.level, 0); });
test('a lighter start on a quick machine works its way up', () => { const p = new Pace(3, 1); walk(p, 60, () => 16.7); assert.equal(p.level, 1); });
test('a screen that only shows every second or third picture does not fool it', () => { const p = new Pace(), shown = (l: number) => Math.ceil((44 - l * 6) / 16.7) * 16.7; walk(p, 60, shown); assert.equal(p.level, 5); });
