import { test } from 'node:test';
import assert from 'node:assert/strict';
import { packSaves, unpackSaves, mergeSaves } from '../js/backup.js';

const prof = (n) => JSON.stringify({ next: n + 1, current: null, history: Array.from({ length: n }, (_, i) => ({ puzzle: i + 1 })) });

test('saves survive a round trip through a link', async () => {
  const saves = { 'wordit.players': '["Jason","Amy"]', 'wordit.profile.Amy': prof(40), 'wordit.len.Amy': '5' };
  const text = await packSaves(saves);
  assert.match(text, /^[zj][A-Za-z0-9_-]+$/);
  assert.deepEqual(await unpackSaves(text), saves);
});

test('broken or foreign links are refused', async () => {
  assert.equal(await unpackSaves('zgarbage'), null);
  assert.equal(await unpackSaves(''), null);
  const other = await packSaves({ 'evil.key': 'x', 'wordit.player': 'Amy' });
  assert.deepEqual(await unpackSaves(other), { 'wordit.player': 'Amy' });
});

test('restore onto an empty phone copies everything', () => {
  const incoming = { 'wordit.players': '["Jason","Amy"]', 'wordit.player': 'Amy', 'wordit.profile.Amy': prof(3), 'wordit.profile5.Jason': prof(2) };
  const { writes, names } = mergeSaves({}, incoming);
  assert.deepEqual(writes, incoming);
  assert.deepEqual(names, ['Jason', 'Amy']);
});

test('restore keeps the longer history and combines players', () => {
  const current = { 'wordit.players': '["Amy","Bob"]', 'wordit.player': 'Bob', 'wordit.profile.Amy': prof(10), 'wordit.profile.Bob': prof(1) };
  const incoming = { 'wordit.players': '["jason","Amy"]', 'wordit.player': 'Amy', 'wordit.profile.Amy': prof(4), 'wordit.profile.jason': prof(7) };
  const { writes, names } = mergeSaves(current, incoming);
  assert.deepEqual(writes, { 'wordit.profile.jason': prof(7), 'wordit.players': '["Amy","Bob","jason"]' });
  assert.deepEqual(names, ['jason']);
  const again = mergeSaves(current, { ...incoming, 'wordit.profile.Amy': prof(20) });
  assert.equal(again.writes['wordit.profile.Amy'], prof(20));
});
