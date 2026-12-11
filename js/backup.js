// Back up every player's saves on this phone as one link, and restore them
// from that link. Saves live in the browser per web address, so this is how
// they move to a new address (or a new phone). The saves ride in the part of
// the link after '#', which never leaves the phone and survives the old
// address redirecting to the new one.
import { findName } from './store.js?v=mxie6lrm';

const PREFIX = 'wordit.';
const HASH_KEY = 'saves=';

// Where restore links open: WORDIT's home on heavygames.win, so a backup made
// on the old github.io address restores straight onto the new one.
export const HOME_URL = 'https://wordit.heavygames.win/';

// ---------- pure helpers (tested) ----------

function toBase64Url(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function pipe(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

// { key: value } of saves -> text for a link. Shrunk when the browser can.
export async function packSaves(entries) {
  const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, keys: entries }));
  if (typeof CompressionStream === 'function') {
    try { return 'z' + toBase64Url(await pipe(bytes, new CompressionStream('deflate-raw'))); } catch {}
  }
  return 'j' + toBase64Url(bytes);
}

// Text from a link -> { key: value } of saves, or null if it isn't one.
export async function unpackSaves(text) {
  try {
    let bytes = fromBase64Url(text.slice(1));
    if (text[0] === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    else if (text[0] !== 'j') return null;
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || data.v !== 1 || typeof data.keys !== 'object') return null;
    const keys = {};
    for (const [k, v] of Object.entries(data.keys)) {
      if (k.startsWith(PREFIX) && typeof v === 'string') keys[k] = v;
    }
    return keys;
  } catch {
    return null;
  }
}

function historyLength(json) {
  try { return JSON.parse(json).history.length || 0; } catch { return -1; }
}

// Work out what to write so the backup joins what's already on this phone
// without losing anything: player lists are combined, a player's saves are
// copied if this phone has none, and if both have saves the one with more
// games played wins. Returns { writes: {key: value}, names: [restored] }.
export function mergeSaves(current, incoming) {
  const writes = {};
  const names = [];
  let players = [];
  try { players = JSON.parse(current['wordit.players']) || []; } catch {}
  let added = [];
  try { added = JSON.parse(incoming['wordit.players']) || []; } catch {}
  const list = [...players];
  for (const n of added) {
    if (typeof n === 'string' && n && !findName(list, n)) list.push(n);
  }
  for (const [k, v] of Object.entries(incoming)) {
    if (k === 'wordit.players') continue;
    const mine = current[k];
    if (mine === undefined || mine === null) writes[k] = v;
    else if (k.startsWith('wordit.profile') && historyLength(v) > historyLength(mine)) writes[k] = v;
  }
  if (list.length !== players.length) writes['wordit.players'] = JSON.stringify(list);
  for (const n of added) {
    if (Object.keys(writes).some((k) => k.startsWith('wordit.profile') && k.endsWith('.' + n))) names.push(n);
  }
  return { writes, names };
}

// ---------- this phone ----------

function allSaves() {
  const out = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) out[k] = localStorage.getItem(k);
    }
  } catch {}
  return out;
}

// A link that restores every player's saves on this phone.
export async function backupLink() {
  const base = HOME_URL || location.href.split('#')[0];
  return `${base}#${HASH_KEY}${await packSaves(allSaves())}`;
}

// If this page was opened from a backup link, merge its saves in and tidy
// the address bar. Returns the names restored ([] if none), or null if the
// link was broken.
export async function restoreFromLink() {
  const hash = location.hash.slice(1);
  if (!hash.startsWith(HASH_KEY)) return [];
  history.replaceState(null, '', location.href.split('#')[0]);
  const incoming = await unpackSaves(hash.slice(HASH_KEY.length));
  if (!incoming) return null;
  const { writes, names } = mergeSaves(allSaves(), incoming);
  try {
    for (const [k, v] of Object.entries(writes)) localStorage.setItem(k, v);
  } catch { return null; }
  return names;
}
