/* AnersM · Android · motor — eklentiden (v3.8.0) alınan bloklar + Android köprüsü. SIL OFL yazı tipleri ./fonts içinde. */
'use strict';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function fmt(sec) {
  if (!isFinite(sec) || sec < 0) return '–:––';
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

function hashStr(s) {
  let h = 2166136261;
  for (const c of String(s || '')) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const ICONS = {
  play: '<path fill="currentColor" stroke="none" d="M7 4.6v14.8a1.1 1.1 0 0 0 1.66.95l12.2-7.4a1.1 1.1 0 0 0 0-1.9L8.66 3.65A1.1 1.1 0 0 0 7 4.6z"/>',
  pause: '<rect fill="currentColor" stroke="none" x="5.5" y="4" width="4.6" height="16" rx="1.3"/><rect fill="currentColor" stroke="none" x="13.9" y="4" width="4.6" height="16" rx="1.3"/>',
  next: '<path fill="currentColor" stroke="none" d="M1.8 6.3v11.4a.95.95 0 0 0 1.47.8L11.6 13v4.7a.95.95 0 0 0 1.47.8l8.75-5.7a.95.95 0 0 0 0-1.6L13.07 5.5a.95.95 0 0 0-1.47.8V11L3.27 5.5a.95.95 0 0 0-1.47.8z"/>',
  prev: '<path fill="currentColor" stroke="none" transform="matrix(-1 0 0 1 24 0)" d="M1.8 6.3v11.4a.95.95 0 0 0 1.47.8L11.6 13v4.7a.95.95 0 0 0 1.47.8l8.75-5.7a.95.95 0 0 0 0-1.6L13.07 5.5a.95.95 0 0 0-1.47.8V11L3.27 5.5a.95.95 0 0 0-1.47.8z"/>',
  shuffle: '<path d="M16 3.5h4.5V8M3.5 19.5l17-16M20.5 16v4.5H16M14.5 14.5l6 6M3.5 4.5l5 5"/>',
  repeat: '<path d="m17 2.5 3.5 3.5L17 9.5"/><path d="M3.5 11.5V10a4 4 0 0 1 4-4h13"/><path d="m7 21.5-3.5-3.5L7 14.5"/><path d="M20.5 12.5V14a4 4 0 0 1-4 4h-13"/>',
  repeat1: '<path d="m17 2.5 3.5 3.5L17 9.5"/><path d="M3.5 11.5V10a4 4 0 0 1 4-4h13"/><path d="m7 21.5-3.5-3.5L7 14.5"/><path d="M20.5 12.5V14a4 4 0 0 1-4 4h-13"/><path d="M11 10.2 12.4 9.5v5.3"/>',
  heart: '<path d="M12 20.3s-7.6-4.5-9.3-9.2C1.5 7.8 3.4 4.4 6.9 4.4c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.5 0 5.4 3.4 4.2 6.7-1.7 4.7-9.3 9.2-9.3 9.2z"/>',
  lyrics: '<path d="M20.5 12a8.5 8.5 0 0 1-12.4 7.55L3.5 20.5l1.1-4.3A8.5 8.5 0 1 1 20.5 12z"/><path fill="currentColor" stroke="none" d="M8.2 9.6a1.7 1.7 0 1 1 1.2 2.9c-.1 1-.6 1.7-1.5 2.2l-.5-.7c.5-.4.8-.9.8-1.6a1.7 1.7 0 0 1 0-2.8zm5.6 0a1.7 1.7 0 1 1 1.2 2.9c-.1 1-.6 1.7-1.5 2.2l-.5-.7c.5-.4.8-.9.8-1.6a1.7 1.7 0 0 1 0-2.8z"/>',
  queue: '<path d="M3.5 6h13M3.5 11.5h13M3.5 17h7.5"/><path fill="currentColor" stroke="none" d="M15 14.2v6.1a.6.6 0 0 0 .9.5l5-3.05a.6.6 0 0 0 0-1L15.9 13.7a.6.6 0 0 0-.9.5z"/>',
  vol: '<path fill="currentColor" stroke="none" d="M11 4.8a.8.8 0 0 0-1.3-.6L5.9 7.5H3.3a.8.8 0 0 0-.8.8v7.4c0 .4.4.8.8.8h2.6l3.8 3.3a.8.8 0 0 0 1.3-.6z"/><path d="M15.2 8.6a5 5 0 0 1 0 6.8M18.3 5.6a9.2 9.2 0 0 1 0 12.8"/>',
  vol1: '<path fill="currentColor" stroke="none" d="M11 4.8a.8.8 0 0 0-1.3-.6L5.9 7.5H3.3a.8.8 0 0 0-.8.8v7.4c0 .4.4.8.8.8h2.6l3.8 3.3a.8.8 0 0 0 1.3-.6z"/><path d="M15.2 8.6a5 5 0 0 1 0 6.8"/>',
  mute: '<path fill="currentColor" stroke="none" d="M11 4.8a.8.8 0 0 0-1.3-.6L5.9 7.5H3.3a.8.8 0 0 0-.8.8v7.4c0 .4.4.8.8.8h2.6l3.8 3.3a.8.8 0 0 0 1.3-.6z"/><path d="m15.5 9.5 5 5M20.5 9.5l-5 5"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.3-4.6L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.3 4.6L20 15.5M20 20v-4.5h-4.5"/>',
  note: '<path d="M9 18V5.2l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16.2" r="2.5"/>',
  expand: '<path d="M14.5 3.5h6v6M9.5 20.5h-6v-6M20.5 3.5l-6.8 6.8M3.5 20.5l6.8-6.8"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  skip: '<path fill="currentColor" stroke="none" d="M4.5 6.2v11.6a.9.9 0 0 0 1.4.75l8.6-5.8a.9.9 0 0 0 0-1.5L5.9 5.45a.9.9 0 0 0-1.4.75z"/><rect fill="currentColor" stroke="none" x="16.6" y="5" width="2.9" height="14" rx="1.2"/>',
  more: '<circle fill="currentColor" stroke="none" cx="5" cy="12" r="1.8"/><circle fill="currentColor" stroke="none" cx="12" cy="12" r="1.8"/><circle fill="currentColor" stroke="none" cx="19" cy="12" r="1.8"/>',
  pip: '<rect x="2.8" y="4.8" width="18.4" height="14.4" rx="2.6"/><rect fill="currentColor" stroke="none" x="11.6" y="11.2" width="7.4" height="5.8" rx="1.3"/>',
  shrink: '<path d="M4 9.5h5.5V4M20 14.5h-5.5V20M9.5 9.5 3.5 3.5M14.5 14.5l6 6"/>',
  moon: '<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M7.5 14h9"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  art: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="12" cy="12" r="3.4"/><circle fill="currentColor" stroke="none" cx="12" cy="12" r="1"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5L18.5 7M9 7V4.5h6V7"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  mark: '<circle cx="12" cy="12" r="8.5"/><circle fill="currentColor" stroke="none" cx="12" cy="12" r="3.6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.8 3.9 5.8 3.9 9s-1.3 6.2-3.9 9c-2.6-2.8-3.9-5.8-3.9-9S9.4 5.8 12 3z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  wave: '<path d="M3 12h2M7 8v8M11 5v14M15 8.5v7M19 10.5v3M21 12h.01"/>',
  quote: '<path fill="currentColor" stroke="none" d="M4 17.5c0-4.7 1.8-8.3 5.6-10.8l1 1.5c-2.3 1.8-3.4 3.7-3.5 5.6h1.3a2.6 2.6 0 0 1 0 5.2H5.9A1.9 1.9 0 0 1 4 17.5zm9.4 0c0-4.7 1.8-8.3 5.6-10.8l1 1.5c-2.3 1.8-3.4 3.7-3.5 5.6h1.3a2.6 2.6 0 0 1 0 5.2h-2.5a1.9 1.9 0 0 1-1.9-1.5z"/>',
  copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V6a2.5 2.5 0 0 0-2.5-2.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>',
  download: '<path d="M12 3.5v12M7 10.5l5 5 5-5M4.5 20.5h15"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.5 7.5 0 0 0 7 6.5l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.5 7.5 0 0 0 2.6-1.5l2.4 1 2-3.4z"/>',
  stage: '<rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v4M8.5 21.5h7"/>',
  save: '<path d="M5 3.5h11l3.5 3.5v12a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V5A1.5 1.5 0 0 1 6 3.5z"/><path d="M8 3.5v5h7v-5M8 20.5v-6h8v6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.6 4.6"/>',
  home: '<path d="M4 11.2 12 4l8 7.2V19a1.5 1.5 0 0 1-1.5 1.5H14v-6h-4v6H5.5A1.5 1.5 0 0 1 4 19z"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.2 8.8-1.9 4.5-4.5 1.9 1.9-4.5z"/>',
  library: '<path d="M5 4.5v15M9.5 4.5v15M14 5l4.5 14"/>',
  drop: '<path d="M12 3.5c3.2 3.9 5.5 6.8 5.5 9.9a5.5 5.5 0 0 1-11 0c0-3.1 2.3-6 5.5-9.9z"/>',
  pin: '<path d="M9 4.5h6l-.8 5.2 3.3 3.3v1.5h-11V13l3.3-3.3L9 4.5zM12 14.5v5.5"/>',
  sliders: '<path d="M5 4v6M5 14v6M12 4v2.5M12 10.5V20M19 4v9M19 17v3"/><circle cx="5" cy="12" r="2"/><circle cx="12" cy="8.5" r="2"/><circle cx="19" cy="15" r="2"/>'
};
const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

const IDLE_PALETTE = [[0.06, 0.09, 0.16], [0.12, 0.18, 0.31], [0.40, 0.31, 0.15], [0.19, 0.29, 0.43], [0.05, 0.07, 0.13]];   // Aners: ink navy, gold, sky

function norm(s) {
  return String(s || '').toLowerCase().replace(/ı/g, 'i').normalize('NFKD')
    .replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
function bigrams(s) {
  const t = s.replace(/ /g, '');
  const out = new Map();
  for (let i = 0; i < t.length - 1; i++) { const b = t.slice(i, i + 2); out.set(b, (out.get(b) || 0) + 1); }
  return out;
}
function similarity(a, b) {
  const na = norm(a), nb = norm(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  if (na.length < 3 || nb.length < 3) return na.includes(nb) || nb.includes(na) ? 0.8 : 0;
  const A = bigrams(na), B = bigrams(nb);
  let inter = 0, total = 0;
  for (const [k, v] of A) { inter += Math.min(v, B.get(k) || 0); total += v; }
  for (const v of B.values()) total += v;
  return total ? (2 * inter) / total : 0;
}
function cleanTitle(t) {
  return String(t || '')
    .replace(/\s*[([](feat\.?|ft\.?|with|prod\.?)[^)\]]*[)\]]/ig, '')
    .replace(/\s*-\s*(\d{4}\s*)?(remaster(ed)?|live|radio edit|single version|version|mono|stereo|deluxe|bonus track|explicit|clean)[^-]*$/ig, '')
    .replace(/\s*[([](\d{4}\s*)?(remaster(ed)?|live|radio edit|single version|official (music )?video|official (lyric )?video|official audio|official visuali[sz]er|visuali[sz]er|lyrics?( video)?|audio|explicit|clean|mv|m\/v|video ?clip|klip)[^)\]]*[)\]]/ig, '')
    .replace(/\s+/g, ' ').trim();
}
function cleanArtist(a) {
  return String(a || '').replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').replace(/\s*(official|resmi)$/i, '').trim();
}
function primaryArtist(a) {
  return cleanArtist(a).split(/\s*(?:,|&| x | feat\.? | ft\.? | and | ve |•)\s*/i)[0].trim();
}

function pack(r) {
  if (!r) return null;
  if (r.instrumental) return { kind: 'instrumental', source: 'LRCLIB' };
  const synced = r.syncedLyrics || '';
  const duration = Number(r.duration) || 0;   // paylaş modunda şarkı süresini buradan öğreniriz
  if (synced && /\[\d{1,3}:\d{1,2}/.test(synced)) return { kind: 'synced', lrc: synced, plain: r.plainLyrics || '', source: 'LRCLIB', duration };
  if ((r.plainLyrics || '').trim()) return { kind: 'plain', plain: r.plainLyrics, source: 'LRCLIB', duration };
  return null;
}
function score(r, title, artist, dur) {
  const ts = Math.max(similarity(r.trackName, title), similarity(cleanTitle(r.trackName), title));
  const as = Math.max(similarity(r.artistName, artist), similarity(primaryArtist(r.artistName), artist));
  if (ts < 0.55 || as < 0.35) return -1;
  let s = ts * 3 + as * 2;
  s += r.syncedLyrics ? 1.6 : r.plainLyrics ? 0.4 : 0;
  if (r.instrumental) s += 0.2;
  if (dur > 0 && r.duration) {
    const off = Math.abs(Number(r.duration) - dur);
    s += 1.8 * Math.max(0, 1 - off / 10);
    if (off > 25) s -= 2;       // most likely a different version (live, extended, music-video intro)
  }
  return s;
}
/** Candidate (artist, title) readings: YouTube video titles often look like "Artist - Song (Official Video)". */
function readings(title, artist) {
  const out = [];
  const t = cleanTitle(title), a = primaryArtist(artist);
  out.push([a, t]);
  const m = /^(.+?)\s+[-–—]\s+(.+)$/.exec(t);
  if (m) {
    const left = primaryArtist(m[1]), right = cleanTitle(m[2]);
    if (similarity(left, a) > 0.5 || /vevo|topic|official|records|music/i.test(artist) || !a) out.unshift([left, right]);
    else out.push([left, right]);
  }
  const seen = new Set();
  return out.filter(([x, y]) => { const k = norm(x) + '|' + norm(y); if (!y || seen.has(k)) return false; seen.add(k); return true; });
}

/**
 * Sözler sırayla şu kaynaklardan aranır; zamanlı (karaoke) sözler her zaman düz metinden önce gelir:
 * 1) LRCLIB (zamanlı/düz)  2) NetEase Cloud Music (zamanlı)  3) lyrics.ovh (düz)
 */
async function findLyrics({ title, artist, album, duration }) {
  const res = await findLrclib({ title, artist, album, duration });
  if (res.kind === 'synced' || res.kind === 'instrumental') return res;
  const ne = await findNetease({ title, artist, duration }).catch(() => null);
  if (ne) return ne;
  if (res.kind === 'plain') return res;
  const ovh = await findOvh({ title, artist }).catch(() => null);
  if (ovh) return ovh;
  return res;
}

const NETEASE = 'https://music.163.com/api';
const NE_CREDIT = /^\[[^\]]*\]\s*(作词|作曲|编曲|制作|監製|监制|混音|和声|吉他|贝斯|鼓|录音|母带|出品|发行|OP|SP|Lyricist|Composer|Arranger|Producer)\s*[:：]/i;

/** NetEase Cloud Music: arama → en iyi eşleşen şarkı → zamanlı LRC. */
async function findNetease({ title, artist, duration }) {
  const dur = Math.round(Number(duration) || 0);
  for (const [a, t] of readings(title, artist)) {
    const sr = await getJSON(NETEASE + '/search/get', { s: `${a} ${t}`.trim(), type: 1, limit: 10, offset: 0 });
    const songs = (sr.data && sr.data.result && sr.data.result.songs) || [];
    const best = songs
      .map(s => ({ id: s.id, trackName: s.name || '', artistName: (s.artists || []).map(x => x.name).join(', '), duration: (s.duration || 0) / 1000, syncedLyrics: true }))
      .map(r => [score(r, t, a, dur), r]).filter(x => x[0] > 0).sort((x, y) => y[0] - x[0])[0];
    if (!best) continue;
    const ly = await getJSON(NETEASE + '/song/lyric', { id: best[1].id, lv: 1, kv: 1, tv: -1 });
    const raw = (ly.data && ly.data.lrc && ly.data.lrc.lyric) || '';
    const lrc = raw.split('\n').filter(l => !NE_CREDIT.test(l)).join('\n');
    if (/\[\d{1,3}:\d{1,2}/.test(lrc) && LyricParser.parseLRC(lrc).filter(e => e.text).length >= 4) {
      return { kind: 'synced', lrc, plain: '', source: 'NetEase', duration: best[1].duration };
    }
  }
  return null;
}

/** lyrics.ovh: ücretsiz, açık söz servisi (düz metin). */
async function findOvh({ title, artist }) {
  for (const [a, t] of readings(title, artist)) {
    if (!a || !t) continue;
    const r = await getJSON(`https://api.lyrics.ovh/v1/${encodeURIComponent(a)}/${encodeURIComponent(t)}`, {});
    let txt = (r.data && r.data.lyrics) || '';
    txt = txt.replace(/\r\n/g, '\n').replace(/^Paroles de la chanson[^\n]*\n/i, '').trim();
    if (txt) return { kind: 'plain', plain: txt, source: 'lyrics.ovh' };
  }
  return null;
}

async function findLrclib({ title, artist, album, duration }) {
  const dur = Math.round(Number(duration) || 0);
  let result = null, networkOk = false;
  for (const [a, t] of readings(title, artist)) {
    if (dur > 0 && album) {
      try {
        const r = await getJSON(LRCLIB + '/get', { track_name: t, artist_name: a, album_name: cleanTitle(album), duration: dur });
        networkOk = true;
        if (r.data) result = pack(r.data);
      } catch (e) { /* fall through to search */ }
    }
    if (result && result.kind === 'synced') return result;
    for (const params of [{ track_name: t, artist_name: a }, { q: `${a} ${t}`.trim() }]) {
      let list;
      try { list = (await getJSON(LRCLIB + '/search', params)).data; networkOk = true; } catch (e) { continue; }
      const best = (Array.isArray(list) ? list : [])
        .map(r => [score(r, t, a, dur), r]).filter(x => x[0] > 0).sort((x, y) => y[0] - x[0])[0];
      const packed = best ? pack(best[1]) : null;
      if (packed && (!result || packed.kind === 'synced')) result = packed;
      if (result && result.kind === 'synced') return result;
    }
  }
  if (result) return result;
  return networkOk ? { kind: 'none' } : { kind: 'error' };
}

function rgb2hsl(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0); else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}
function hsl2rgb(h, s, l) {
  h = ((h % 1) + 1) % 1;
  if (s === 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = ((t % 1) + 1) % 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
}
function extract(d) {
  const bins = new Map();
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const key = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
    let b = bins.get(key);
    if (!b) { b = { r: 0, g: 0, b: 0, n: 0 }; bins.set(key, b); }
    b.r += d[i]; b.g += d[i + 1]; b.b += d[i + 2]; b.n++;
  }
  const cand = [...bins.values()].map(b => {
    const r = b.r / b.n / 255, g = b.g / b.n / 255, bb = b.b / b.n / 255;
    const [h, s, l] = rgb2hsl(r, g, bb);
    let sc = b.n * (0.35 + s * 1.5);
    if (l < 0.07 || l > 0.93) sc *= 0.12;
    return { rgb: [r, g, bb], h, s, l, n: b.n, score: sc };
  }).sort((a, b) => b.score - a.score);
  if (!cand.length) throw new Error('empty image');
  const picked = [];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (const c of cand) { if (picked.every(p => dist(p.rgb, c.rgb) > 0.17)) picked.push(c); if (picked.length === 5) break; }
  const gray = picked.every(p => p.s < 0.12);
  let k = 0;
  while (picked.length < 5) {
    const base = picked[k % picked.length];
    const dh = (k % 2 ? -1 : 1) * (0.05 + 0.03 * k);
    const rgb = hsl2rgb(base.h + dh, base.s, clamp(base.l + (k % 2 ? -0.12 : 0.1), 0, 1));
    picked.push({ rgb, h: base.h + dh, s: base.s, l: base.l, n: 1 });
    k++;
  }
  const colors = picked.map(p => {
    const s = gray ? Math.min(p.s, 0.08) : (p.s < 0.1 ? p.s : clamp(p.s * 1.18, 0.28, 0.92));
    return hsl2rgb(p.h, s, clamp(p.l, 0.13, 0.54));
  });
  const vivid = picked.slice().sort((a, b) => (b.s * (1 - Math.abs(b.l - 0.5))) - (a.s * (1 - Math.abs(a.l - 0.5))))[0];
  const accent = hsl2rgb(vivid.h, gray ? 0.05 : clamp(vivid.s, 0.45, 0.9), 0.64).map(v => Math.round(v * 255));
  return { colors, accent };
}

const FRAG = `
precision mediump float;
uniform vec2 uRes; uniform float uT; uniform float uE;
uniform vec3 uC[5];
uniform sampler2D uA; uniform sampler2D uB; uniform float uMix; uniform float uTex; uniform float uS; uniform float uK;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  float a=h21(i),b=h21(i+vec2(1.,0.)),c=h21(i+vec2(0.,1.)),d=h21(i+vec2(1.,1.));
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);
  for(int i=0;i<4;i++){v+=a*vn(p);p=m*p;a*=.5;}return v;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 art(vec2 p){return mix(texture2D(uA,p).rgb,texture2D(uB,p).rgb,uMix);}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  float asp=uRes.x/uRes.y;
  vec2 p=(uv-.5)*vec2(asp,1.);
  float t=uT;
  vec2 q=vec2(fbm(p*1.15+vec2(0.,t*.055)),fbm(p*1.15+vec2(3.1,-t*.047)));
  vec2 r=vec2(fbm(p*.9+q*1.6+vec2(1.7,9.2)+t*.03),fbm(p*.9+q*1.6+vec2(8.3,2.8)-t*.028));
  /* uS: 0 Akış · 1 Aurora · 2 Kapak · 3 Sade (Akış, frozen: drawn only when something changes) */
  float cov=step(1.5,uS)*step(uS,2.5);
  vec2 w=p+(r-.5)*mix(1.25+uE*.55,.42+uE*.2,cov);
  vec3 col=vec3(0.);
  if(uS<.5||uS>1.5){            /* Aurora paints its own sky: skip the blend there */
    float ws=0.;
    for(int i=0;i<5;i++){
      float fi=float(i);
      vec2 c=vec2(sin(t*(.11+fi*.023)+fi*1.71)*.58*asp,cos(t*(.09+fi*.031)+fi*2.33)*.46);
      float d=length(w-c);
      float wt=1./(pow(d,2.4)+.035);
      col+=uC[i]*wt;ws+=wt;
    }
    col/=ws;
  }
  float n=fbm(w*1.8+t*.035);
  if(uS>.5&&uS<1.5){
    /* Aurora: curtains of the palette hanging over a dark sky, swaying slowly; they flare with the music */
    vec3 sky=uC[0]*.32+vec3(.012,.018,.03);
    vec3 au=sky;
    for(int i=1;i<5;i++){
      float fi=float(i);
      float x=p.x+(fbm(vec2(p.x*.7+fi*3.1,t*.045))-.5)*.9;
      float base=-.12+.22*sin(x*(1.1+fi*.17)+t*(.07+fi*.019)+fi*1.9)+(fi-2.5)*.07;
      float d=p.y-base;
      float rays=.55+.45*fbm(vec2(x*7.+fi*5.,t*.12));
      float curtain=smoothstep(-.035,.015,d)*exp(-max(d,0.)*(2.6-uE*.9))*rays;
      au+=uC[i]*curtain*(.62+uE*.5);
    }
    col=au;
  }
  if(cov>.5&&uTex>.001){
    /* Kapak: the cover, huge and barely moving, under a soft blur of its own colours */
    vec2 b1=rot(t*.006)*(p*.55)+.5;
    vec3 a=art(b1)*.62+art(b1+vec2(.04,.03))*.38;
    a=a*.82+.04;
    col=mix(col,a,uTex*.88);
  }
  if(uTex>.001&&uS<.5||uTex>.001&&uS>2.5){
    /* the cover itself, melted: two slowly counter-rotating, domain-warped samples of a 32x32 copy */
    vec2 a1=rot(t*.017)*(w*.6)+.5;
    vec2 a2=rot(-t*.012+1.7)*(w*.36+vec2(.13,-.09))+.5;
    vec3 a=mix(art(a1),art(a2),.42);
    float l=dot(a,vec3(.299,.587,.114));
    a=mix(vec3(l),a,1.18);
    a=clamp(a,0.,1.);
    a=a*a*.5+a*.4;
    a*=.8+.36*n;
    col=mix(col,a,uTex*.66);
  }
  col*=.84+.32*n+uE*.16+uK*.16;
  col=mix(col,col*col*1.6,.12);
  col*=mix(.58,1.04,smoothstep(1.2,.12,length(p*vec2(.85,1.1))));
  gl_FragColor=vec4(col,1.);
}`;
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

const VOWELS = /[aeıioöuüâîûyàáäãåæéèêëíìïóòôõøúùûœаеёиоуыэюяαεηιουωاأإآويىאוי]+/gi;
function syllables(word) {
  const m = String(word).match(VOWELS);
  if (m) return m.length;
  return Math.max(1, Math.round(String(word).length / 2));
}
const CJK = /[぀-ヿ㐀-䶿一-鿿豈-﫿]/;
/* letters may only be drawn one by one in scripts whose letters don't join or reorder */
const SPLITTABLE = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{M}\p{P}\p{N}\p{S}]+$/u;
const graphemes = (() => {
  try { const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' }); return s => Array.from(seg.segment(s), x => x.segment); }
  catch (e) { return s => Array.from(s); }
})();

const LyricParser = {
  timeOf(min, sec) { return parseInt(min, 10) * 60 + parseFloat(String(sec).replace(':', '.')); },
  parseLRC(text) {
    const out = [];
    let offsetMs = 0;
    const tagRx = /\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g;
    for (const raw of String(text).split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      const off = /^\[offset:\s*([+-]?\d+)\s*\]/i.exec(line);
      if (off) { offsetMs = parseInt(off[1], 10) || 0; continue; }
      if (/^\[(ar|ti|al|au|by|re|ve|length|tool|#):/i.test(line)) continue;
      const tags = [...line.matchAll(tagRx)];
      if (!tags.length) continue;
      let body = line.replace(tagRx, '').trim();
      let words = null;
      const wRx = /<(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)>([^<]*)/g;
      if (/<\d{1,3}:\d{1,2}/.test(body)) {
        words = [];
        for (const m of body.matchAll(wRx)) { const txt = m[3]; if (txt.trim()) words.push({ s: this.timeOf(m[1], m[2]), text: txt }); }
        body = body.replace(/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g, '').replace(/\s+/g, ' ').trim();
        if (!words.length) words = null;
      }
      const bg = /^\(.*\)$/.test(body) && body.length > 2;
      for (const tg of tags) out.push({ t: this.timeOf(tg[1], tg[2]), text: body, words: words ? words.map(w => Object.assign({}, w)) : null, bg });
    }
    out.sort((a, b) => a.t - b.t);
    if (offsetMs) for (const e of out) { e.t -= offsetMs / 1000; if (e.words) for (const w of e.words) w.s -= offsetMs / 1000; }
    return out;
  },
  estimate(text) {
    const n = String(text).split(/\s+/).filter(Boolean).reduce((a, w) => a + syllables(w), 0);
    return clamp(0.7 + n * 0.23, 1.1, 9);
  },
  build(entries, duration) {
    const L = [];
    const total = duration > 0 ? duration : (entries.length ? entries[entries.length - 1].t + 8 : 0);
    const firstReal = entries.find(e => e.text);
    if (firstReal && firstReal.t > 4.5) L.push({ type: 'dots', start: Math.min(0.6, firstReal.t / 4), end: firstReal.t });
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      let j = i + 1;
      while (j < entries.length && entries[j].t <= e.t) j++;
      const next = j < entries.length ? entries[j].t : Math.max(total, e.t + this.estimate(e.text) + 2);
      if (!e.text) {
        if (next - e.t >= 4) L.push({ type: 'dots', start: e.t, end: next });
        continue;
      }
      const sing = this.estimate(e.text);
      let end = next;
      const longGap = next - e.t > sing + 6;
      if (longGap) end = e.t + sing + 0.8;
      L.push(this.line(e, e.t, end));
      if (longGap && entries[j] && entries[j].text) L.push({ type: 'dots', start: end, end: next });
    }
    return L;
  },
  line(e, start, end) {
    const text = e.text;
    const span = Math.max(0.4, end - start);
    let words;
    if (e.words && e.words.length) {
      words = e.words.map((w, k) => {
        const nx = e.words[k + 1] ? e.words[k + 1].s : Math.min(end, w.s + Math.max(0.35, syllables(w.text) * 0.28));
        return { s: w.s, e: Math.max(w.s + 0.08, nx), text: w.text };
      });
    } else {
      const tokens = CJK.test(text) && !/\s/.test(text) ? Array.from(text) : text.split(/(\s+)/).filter(x => x.length && !/^\s+$/.test(x));
      const weights = tokens.map(tk => syllables(tk) + 0.6);
      const totalW = weights.reduce((a, b) => a + b, 0) || 1;
      const singDur = Math.min(span * 0.92, this.estimate(text) * 1.25 + 0.4);
      let acc = start;
      words = tokens.map((tk, k) => {
        const d = singDur * weights[k] / totalW;
        const w = { s: acc, e: acc + d, text: tk };
        acc += d;
        return w;
      });
    }
    return { type: 'line', start, end, text, words, bg: !!e.bg };
  }
};

const SLANG = [
  [/\b(gon)na\b/gi, 'going to'], [/\b(wan)na\b/gi, 'want to'], [/\b(got)ta\b/gi, 'got to'], [/\bhafta\b/gi, 'have to'],
  [/\boughta\b/gi, 'ought to'], [/\btryna\b/gi, 'trying to'], [/\blemme\b/gi, 'let me'], [/\bgimme\b/gi, 'give me'],
  [/\bkinda\b/gi, 'kind of'], [/\bsorta\b/gi, 'sort of'], [/\boutta\b/gi, 'out of'], [/\blotta\b/gi, 'lot of'],
  [/\bdunno\b/gi, "don't know"], [/\bain't\b/gi, 'is not'], [/\by'all\b/gi, 'you all'], [/\bya\b/gi, 'you'],
  [/(^|\s)'?cause\b/gi, '$1because'], [/\bcuz\b/gi, 'because'], [/\bcos\b/gi, 'because'], [/\b'til\b/gi, 'until'], [/\btil\b/gi, 'until'],
  [/\b'em\b/gi, 'them'], [/\bo'\b/gi, 'of'], [/\bluv\b/gi, 'love'], [/\bimma\b/gi, "I'm going to"], [/\bi'ma\b/gi, "I'm going to"],
  [/\b(\w{2,})in'(?=\s|$|[,.!?])/gi, '$1ing'], [/\bnothin\b/gi, 'nothing'], [/\bsomethin\b/gi, 'something'], [/\bdoin\b/gi, 'doing']
];
const INTERJ = /^(?:oh+|ooh+|o+h+|ah+|aah+|yeah+|yea+h?|ya+y|hey+|woah+|whoa+|wo+|na+|la+|da+|uh+|um+|mm+|hm+|ha+|eh+|ay+|ayy+|yo+|huh|baby|oh-oh|uh-huh|ooh-ooh|la-la|na-na|yeah-yeah|ohh+|hmm+)$/i;


/* =====================================================================
   AnersM · Android köprüsü ve motor yapıştırıcısı
   (yukarıdaki bloklar eklentiden birebir alındı; aşağısı Android'e uyarlandı)
   ===================================================================== */
const LRCLIB = 'https://lrclib.net/api';

/* ---------- native köprü (tarayıcıda denemek için sessiz yedek) ---------- */
const Native = window.AnersMNative || {
  ready() {}, cmd() {}, seek() {}, http() {}, setMode() {}, patch() {}, openApp() {}, close() {}
};

/* ---------- olay yolu ---------- */
const listeners = {};
const on = (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); };
const emit = (ev, ...a) => { (listeners[ev] || []).forEach(fn => { try { fn(...a); } catch (e) { console.error('[AnersM]', ev, e); } }); };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ---------- ayarlar (Java tarafındaki Prefs.defaults ile aynı anahtarlar) ---------- */
const settings = { mode: 'card', size: 'm', bg: 'flow', font: 'serif', scale: 1, blur: 8, translate: false, opacity: 1, onlyYtm: true, anySource: false, lock: false };

/* ---------- ağ: istekler Java üzerinden gider (CORS yok, disk önbelleği var) ---------- */
const Net = {
  n: 0, wait: new Map(),
  get(url, ttl = 0, ms = 25000) { return this.call(id => Native.http(id, url, ttl), ms); },
  call(send, ms) {
    return new Promise((resolve, reject) => {
      const id = ++this.n;
      const t = setTimeout(() => { this.wait.delete(id); reject(new Error('zaman aşımı')); }, ms);
      this.wait.set(id, { resolve, t });
      try { send(id); } catch (e) { clearTimeout(t); this.wait.delete(id); reject(e); }
    });
  },
  result(e) {
    const w = this.wait.get(e.id);
    if (!w) return;
    clearTimeout(w.t); this.wait.delete(e.id);
    w.resolve({ status: e.status, body: e.body });
  }
};

async function getJSON(url, params) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  const full = url + (qs.toString() ? '?' + qs : '');
  const r = await Net.get(full, 14 * 86400);
  if (r.status === 404) return { status: 404, data: null };
  if (r.status < 200 || r.status >= 300) throw new Error('HTTP ' + r.status);
  return { status: r.status, data: JSON.parse(r.body) };
}

/* ---------- saat: Android'in verdiği konumdan ilerler ---------- */
const Clock = {
  pos: 0, at: 0, playing: false, speed: 1,
  set(pos, playing, speed) { this.pos = pos; this.at = performance.now(); this.playing = !!playing; this.speed = speed > 0 ? speed : 1; },
  time() { return this.playing ? this.pos + (performance.now() - this.at) / 1000 * this.speed : this.pos; }
};

const Offsets = {
  get(k) { try { return parseFloat(localStorage.getItem('anersm.off.' + k)) || 0; } catch (e) { return 0; } },
  put(k, v) { try { if (v) localStorage.setItem('anersm.off.' + k, String(v)); else localStorage.removeItem('anersm.off.' + k); } catch (e) { /* yok say */ } }
};

/* ---------- palet: kapaktan beş renk + 32×32 doku ---------- */
const Palette = {
  cache: new Map(),
  fromHash(seed) {
    const h = (hashStr(seed) % 360) / 360;
    const spec = [[0, 0.58, 0.30], [0.075, 0.62, 0.40], [-0.1, 0.5, 0.24], [0.19, 0.46, 0.34], [0.5, 0.36, 0.2]];
    return { colors: spec.map(([dh, s, l]) => hsl2rgb(h + dh, s, l)), accent: hsl2rgb(h, 0.7, 0.64).map(v => Math.round(v * 255)), texBytes: null, texSize: 0 };
  },
  idle() { return { colors: IDLE_PALETTE, accent: [227, 200, 139], texBytes: null, texSize: 0 }; },
  async analyze(dataUrl, seed) {
    const key = dataUrl.length + ':' + dataUrl.slice(-64);
    if (this.cache.has(key)) return this.cache.get(key);
    let res;
    try {
      const img = new Image();
      img.src = dataUrl;
      await img.decode();
      const draw = S => {
        const cv = document.createElement('canvas'); cv.width = cv.height = S;
        const g = cv.getContext('2d', { willReadFrequently: true });
        const side = Math.min(img.naturalWidth, img.naturalHeight);       // kare kırp: video kapakları 16:9 gelebilir
        g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, S, S);
        return g.getImageData(0, 0, S, S).data;
      };
      res = extract(draw(40));
      res.texBytes = new Uint8Array(draw(32).buffer.slice(0));
      res.texSize = 32;
    } catch (e) {
      res = this.fromHash(seed || 'x');
    }
    this.cache.set(key, res);
    if (this.cache.size > 30) this.cache.delete(this.cache.keys().next().value);
    return res;
  }
};

/* ---------- akışkan arka plan (eklentiden; yansıtma/ritim bağımlılıkları çıkarıldı) ---------- */
const BGSTYLES = { flow: 0, aurora: 1, cover: 2, still: 3 };
const Fluid = {
  canvas: null, gl: null, g2: null, u: {}, mode: 'none',
  cur: IDLE_PALETTE.map(c => c.slice()), target: IDLE_PALETTE.map(c => c.slice()),
  t: Math.random() * 100, energy: 0.3, last: 0, lastDraw: 0, scale: 0.18, dirty: true,
  tex: [], mix: 0, mixTarget: 0, texAmt: 0, texTarget: 0, lastTex: null, style: 'flow', playing: false, w: 0, h: 0,
  init(canvas) {
    this.canvas = canvas;
    try { this.initGL(); } catch (e) { this.mode = 'none'; }
    if (this.mode !== 'gl') { this.g2 = canvas.getContext('2d'); this.mode = this.g2 ? '2d' : 'none'; }
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.mode = 'lost'; }, false);
    canvas.addEventListener('webglcontextrestored', () => { try { this.initGL(); this.resize(this.w, this.h); } catch (e) { this.mode = 'none'; } }, false);
  },
  initGL() {
    const gl = this.canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('no webgl');
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {
      res: gl.getUniformLocation(prog, 'uRes'), t: gl.getUniformLocation(prog, 'uT'), e: gl.getUniformLocation(prog, 'uE'), c: gl.getUniformLocation(prog, 'uC'),
      a: gl.getUniformLocation(prog, 'uA'), b: gl.getUniformLocation(prog, 'uB'), mix: gl.getUniformLocation(prog, 'uMix'), tex: gl.getUniformLocation(prog, 'uTex'), s: gl.getUniformLocation(prog, 'uS'), k: gl.getUniformLocation(prog, 'uK')
    };
    this.tex = [0, 1].map(unit => {
      const tx = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 18, 24, 255]));
      return tx;
    });
    gl.uniform1i(this.u.a, 0);
    gl.uniform1i(this.u.b, 1);
    this.gl = gl; this.mode = 'gl';
    if (this.lastTex) { const [bytes, size] = this.lastTex; this.lastTex = null; this.setTexture(bytes, size, true); }
  },
  setStyle(s) { this.style = BGSTYLES[s] !== undefined ? s : 'flow'; this.dirty = true; },
  resize(cssW, cssH) {
    if (!this.canvas || !cssW || !cssH) return;
    this.w = cssW; this.h = cssH;
    const w = Math.max(40, Math.round(cssW * this.scale));
    const h = Math.max(40, Math.round(cssH * this.scale));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    if (this.gl) this.gl.viewport(0, 0, w, h);
    this.dirty = true;
  },
  setColors(cols) { this.target = cols.map(c => c.slice()); this.dirty = true; },
  setTexture(bytes, size, instant = false) {
    if (!bytes || !size || bytes.length !== size * size * 4) { this.texTarget = 0; this.dirty = true; return; }
    this.lastTex = [bytes, size];
    const gl = this.gl;
    if (!gl || this.mode !== 'gl') return;
    const slot = this.mixTarget > 0.5 ? 0 : 1;
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(gl.TEXTURE_2D, this.tex[slot]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    this.mixTarget = slot;
    if (instant || this.texAmt < 0.01) this.mix = slot;
    this.texTarget = 1;
    this.dirty = true;
  },
  frame(now) {
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0.016;
    this.last = now;
    const k = 1 - Math.exp(-dt * 1.7), km = 1 - Math.exp(-dt * 1.5);
    let moving = false;
    if (Math.abs(this.mixTarget - this.mix) > 0.002) { this.mix += (this.mixTarget - this.mix) * km; moving = true; } else this.mix = this.mixTarget;
    if (Math.abs(this.texTarget - this.texAmt) > 0.002) { this.texAmt += (this.texTarget - this.texAmt) * km; moving = true; } else this.texAmt = this.texTarget;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
      const d = this.target[i][j] - this.cur[i][j];
      if (Math.abs(d) > 0.002) { this.cur[i][j] += d * k; moving = true; } else this.cur[i][j] = this.target[i][j];
    }
    const e = this.playing ? 0.34 + 0.08 * Math.sin(now / 700) + 0.04 * Math.sin(now / 263) : 0.26;
    this.energy += (e - this.energy) * (1 - Math.exp(-dt * 4));
    const still = this.style === 'still';
    if (still && !moving && !this.dirty) return;
    if (!still) this.t += dt * (this.playing ? 0.6 + this.energy * 0.9 : 0.2);
    const fps = still ? 60 : (this.playing || moving ? 30 : 12);
    if (now - this.lastDraw < 1000 / fps - 2 && !this.dirty) return;
    this.lastDraw = now; this.dirty = false;
    this.draw();
  },
  draw() {
    const w = this.canvas.width, h = this.canvas.height;
    if (this.mode === 'gl') {
      const gl = this.gl;
      gl.uniform2f(this.u.res, w, h);
      gl.uniform1f(this.u.t, this.t);
      gl.uniform1f(this.u.e, this.energy);
      const buf = this.cbuf || (this.cbuf = new Float32Array(15));
      for (let i = 0; i < 5; i++) { buf[i * 3] = this.cur[i][0]; buf[i * 3 + 1] = this.cur[i][1]; buf[i * 3 + 2] = this.cur[i][2]; }
      gl.uniform3fv(this.u.c, buf);
      gl.uniform1f(this.u.mix, this.mix);
      gl.uniform1f(this.u.tex, this.texAmt);
      gl.uniform1f(this.u.s, BGSTYLES[this.style] || 0);
      gl.uniform1f(this.u.k, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (this.mode === '2d') {
      const g = this.g2, t = this.t, c = this.cur;
      const css = (col, a) => `rgba(${Math.round(col[0] * 255)},${Math.round(col[1] * 255)},${Math.round(col[2] * 255)},${a})`;
      g.fillStyle = css(c[0], 1); g.fillRect(0, 0, w, h);
      for (let i = 1; i < 5; i++) {
        const x = w * (0.5 + 0.42 * Math.sin(t * (0.11 + i * 0.023) + i * 1.7));
        const y = h * (0.5 + 0.4 * Math.cos(t * (0.09 + i * 0.031) + i * 2.3));
        const r = Math.max(w, h) * (0.55 + 0.1 * this.energy);
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, css(c[i], 0.9)); gr.addColorStop(1, css(c[i], 0));
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      }
    }
  }
};

/* ---------- sözler: LRCLIB'den bul, ayrıştır, yaz ---------- */
const CJKRX = CJK;
const Lyrics = {
  el: null, track: null, state: 'idle', data: null, lines: [], active: -2, key: '',
  offset: 0, free: false, freeShift: null, baseShift: 0, freeTimer: 0,
  reqId: 0, posQueued: false, drag: null, suppressClick: false, trMap: null, running: false,
  init(el) {
    this.el = el;
    new ResizeObserver(() => { if (this.isSynced() && this.visible()) this.positions(false); }).observe(el);
    el.addEventListener('pointerdown', e => this.onPointerDown(e));
    el.addEventListener('click', e => this.onClick(e));
    this.applyScale();
  },
  visible() { return !!(this.el && this.el.offsetParent); },
  applyScale() {
    document.documentElement.style.setProperty('--lyr-scale', settings.scale);
    document.documentElement.style.setProperty('--lyr-font-family', settings.font === 'sans' ? 'var(--font)' : 'var(--serif)');
    document.documentElement.style.setProperty('--lyr-weight', settings.font === 'sans' ? '780' : '620');
    document.documentElement.style.setProperty('--lyr-track', settings.font === 'sans' ? '-.022em' : '-.012em');
    if (this.el) this.el.classList.toggle('noblur', settings.blur <= 0);
  },
  isSynced() { return this.state === 'synced' && this.lines.length > 0; },
  trackKey(t) { return t ? norm(primaryArtist(t.artist)) + '|' + norm(cleanTitle(t.title)) : ''; },
  async load(track) {
    const req = ++this.reqId;
    this.track = track;
    this.reset();
    this.key = this.trackKey(track);
    if (!track || !track.title) { this.state = 'idle'; this.render(); emit('lyrics-state'); return; }
    this.state = 'loading'; this.render(); emit('lyrics-state');
    let res;
    try { res = await findLyrics({ title: track.title, artist: track.artist, album: track.album || '', duration: track.dur }); }
    catch (e) { res = { kind: 'error' }; }
    if (req !== this.reqId) return;
    this.setResult(res, track);
  },
  loadDemo(track, lrc) {
    ++this.reqId;
    this.track = track; this.reset(); this.key = 'demo';
    this.setResult({ kind: 'synced', lrc, plain: '', source: 'demo' }, track);
  },
  setResult(res, track) {
    this.data = res;
    if (res.kind === 'synced') {
      const entries = LyricParser.parseLRC(res.lrc);
      if (entries.filter(e => e.text).length) {
        this.lines = LyricParser.build(entries, track.dur || res.duration || 0);
        this.state = 'synced';
      } else this.state = res.plain ? 'plain' : 'none';
    } else this.state = res.kind === 'plain' ? 'plain' : res.kind === 'instrumental' ? 'instrumental' : res.kind === 'error' ? 'error' : 'none';
    this.offset = Offsets.get(this.key);
    this.render();
    emit('lyrics-state');
    if (settings.translate) Translate.apply();
  },
  reset() {
    this.lines = []; this.active = -2; this.free = false; this.freeShift = null; this.data = null; this.trMap = null; this.running = false;
    clearTimeout(this.freeTimer);
    Translate.reqId++;
    Translate.state = '';
    if (this.el) this.el.classList.remove('free', 'scrolling', 'instant');
  },
  retry() { if (this.track) this.load(this.track); },

  /* ---------- çizim ---------- */
  render() {
    const el = this.el;
    if (!el) return;
    if (this.state === 'synced') {
      const kin = true;
      const html = this.lines.map((ln, i) => {
        if (ln.type === 'dots') return `<div class="lyr-dots" data-i="${i}" aria-hidden="true"><i></i><i></i><i></i></div>`;
        const cjk = CJK.test(ln.text) && !/\s/.test(ln.text);
        const words = ln.words.map((w, k) => {
          const d = w.e - w.s;
          const ch = kin && !cjk && d >= 0.9 && SPLITTABLE.test(w.text) ? graphemes(w.text) : null;
          if (ch && ch.length >= 2 && ch.length <= 16 && d / ch.length >= 0.115) {
            return `<span class="w long" data-k="${k}" style="--n:${ch.length}"><span class="sr">${esc(w.text)}</span><span aria-hidden="true">${ch.map((c, j) => `<span class="ch" style="--c:${j}">${esc(c)}</span>`).join('')}</span></span>`;
          }
          return `<span class="w" data-k="${k}">${esc(w.text)}</span>`;
        }).join(cjk ? '' : ' ');
        return `<div class="lyr-line${ln.bg ? ' bg' : ''}" data-i="${i}" style="--i:${Math.min(i, 16)}">${words}</div>`;
      }).join('');
      el.innerHTML = `<div class="lyr-track">${html}<span class="lyr-credit">Sözler: ${this.data && this.data.source === 'NetEase' ? 'NetEase Cloud Music' : 'LRCLIB · topluluk katkısı'}</span></div>`;
      $$('.lyr-line, .lyr-dots', el).forEach(n => { const ln = this.lines[+n.dataset.i]; ln.el = n; if (ln.type === 'line') ln.wEls = $$('.w', n); });
      this.free = false; this.freeShift = null;
      el.classList.add('instant', 'enter');
      clearTimeout(this.enterTimer);
      this.enterTimer = setTimeout(() => el.classList.remove('enter'), 1600);
      this.active = -2;
      requestAnimationFrame(() => { this.tick(true, false); requestAnimationFrame(() => el.classList.remove('instant')); });
      this.attachTr();
    } else if (this.state === 'plain') {
      const txt = (this.data && this.data.plain) || '';
      const map = settings.translate ? this.trMap : null;
      const line = s => {
        const tx = map && map.get(s.trim());
        const show = tx && tx.trim().toLowerCase() !== s.trim().toLowerCase();
        return `<span class="pl">${esc(s)}</span>` + (show ? `<span class="ptr">${esc(tx)}</span>` : '');
      };
      const paras = txt.split(/\n\s*\n/).map(p => `<p>${p.trim().split('\n').map(line).join('')}</p>`).join('');
      el.innerHTML = `<div class="lyrics-plain"><div class="plain-cta"><b>Bu sözler zamanlanmamış.</b><span>Satırlar şarkıyla birlikte akmaz; yine de buradan okuyabilirsin.</span></div>${paras}<span class="lyr-credit">Senkronize olmayan sözler · ${esc((this.data && this.data.source) || 'LRCLIB')}</span></div>`;
    } else if (this.state === 'loading') {
      el.innerHTML = '<div class="lyr-loading" aria-label="Sözler yükleniyor"><div class="sk" style="width:72%"></div><div class="sk" style="width:54%"></div><div class="sk" style="width:80%"></div><div class="sk" style="width:46%"></div></div>';
    } else if (this.state === 'instrumental') {
      el.innerHTML = '<div class="lyrics-msg"><h3>♪ Enstrümantal</h3><p>Bu parçada söz yok — müziğin tadını çıkar.</p></div>';
    } else if (this.state === 'error') {
      el.innerHTML = '<div class="lyrics-msg"><h3>Sözlere ulaşılamadı</h3><p>Söz arşivine (LRCLIB) bağlanılamadı. İnternet bağlantını kontrol et.</p><div class="row"><button class="pill-btn" data-act="retry">Tekrar dene</button></div></div>';
    } else if (this.state === 'none') {
      const t = this.track;
      el.innerHTML = `<div class="lyrics-msg"><h3>Senkron söz bulunamadı</h3><p>Topluluk arşivinde “${esc(cleanTitle(t ? t.title : ''))}” için kayıt yok.</p><div class="row"><button class="pill-btn" data-act="retry">Tekrar ara</button></div></div>`;
    } else {
      el.innerHTML = '<div class="lyrics-msg"><h3>Sözler burada akacak</h3><p>YouTube Music\'te bir şarkı başlattığında senkron sözler otomatik yüklenir ve kelime kelime ilerler.</p></div>';
    }
  },
  /** Küçük görünümlerde (kart, çubuk) gösterilecek durum yazısı. */
  statusText() {
    return { loading: 'Sözler yükleniyor…', plain: 'Sözler zamanlanmamış — tam ekranda oku.', instrumental: '♪ Enstrümantal', none: 'Bu şarkı için senkron söz bulunamadı.', error: 'Sözlere ulaşılamadı.', idle: 'AnersM hazır — bir şarkı başlat.' }[this.state] || '♪';
  },
  attachTr() {
    if (this.el && this.state === 'plain') { this.render(); return; }   // düz sözler: çeviriyle yeniden yaz
    if (!this.el || !this.isSynced()) return;
    const map = this.trMap;
    $$('.lyr-line .tr', this.el).forEach(n => n.remove());
    this.el.classList.toggle('translated', !!(map && map.size && settings.translate));
    if (!map || !settings.translate) { this.schedulePositions(); return; }
    for (const l of this.lines) {
      if (l.type !== 'line' || !l.el) continue;
      const tx = map.get(l.text);
      if (!tx || tx.trim().toLowerCase() === l.text.trim().toLowerCase()) continue;
      const s = document.createElement('span');
      s.className = 'tr'; s.textContent = tx;
      l.el.appendChild(s);
    }
    this.schedulePositions();
  },

  /* ---------- zamanlama ---------- */
  findIndex(t) {
    const L = this.lines;
    if (!L.length || t < L[0].start) return -1;
    let lo = 0, hi = L.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (L[mid].start <= t) lo = mid; else hi = mid - 1; }
    if (L[lo].type === 'dots' && t >= L[lo].end && lo + 1 < L.length) return lo + 1;
    return lo;
  },
  tick(force, animate = true) {
    if (!this.isSynced()) return;
    const t = Clock.time() + this.offset;
    const i = this.findIndex(t);
    if (i !== this.active || force) this.setActive(i, animate);
    const ln = this.lines[i];
    if (!ln || !ln.el) return;
    if (ln.type === 'line') {
      for (let k = 0; k < ln.words.length; k++) {
        const w = ln.words[k], wel = ln.wEls[k];
        const p = clamp((t - w.s) / Math.max(0.05, w.e - w.s), 0, 1);
        if (w.lp === undefined || Math.abs(p - w.lp) > 0.004 || (p === 1 && w.lp !== 1) || (p === 0 && w.lp !== 0)) {
          wel.style.setProperty('--p', (p * 100).toFixed(1));
          w.lp = p;
          const onState = p > 0;
          if (onState !== !!w.on) { wel.classList.toggle('on', onState); w.on = onState; }
        }
      }
    } else if (ln.type === 'dots') {
      const p = clamp((t - ln.start) / Math.max(0.1, ln.end - ln.start), 0, 1);
      const dots = ln.el.children;
      for (let k = 0; k < 3; k++) {
        const v = clamp(p * 3 - k, 0, 1);
        dots[k].style.opacity = (0.25 + 0.75 * v).toFixed(2);
        dots[k].style.transform = `scale(${(0.7 + 0.3 * v).toFixed(3)})`;
      }
      const ending = ln.end - t < 0.5;
      if (ending !== !!ln.ending) { ln.ending = ending; ln.el.classList.toggle('ending', ending); }
    }
  },
  setActive(i, animate) {
    const L = this.lines;
    const prev = L[this.active];
    if (prev && prev.el) {
      prev.el.classList.remove('active', 'ending'); prev.ending = false;
      if (prev.type === 'line') prev.words.forEach((w, k) => { w.lp = undefined; w.on = false; const e = prev.wEls[k]; e.classList.remove('on'); e.style.removeProperty('--p'); });
    }
    this.active = i;
    const cur = L[i];
    if (cur && cur.el) cur.el.classList.add('active');
    this.positions(animate);
  },
  anchorY() { return this.el.clientHeight * 0.34; },
  bounds() {
    const L = this.lines.filter(l => l.el);
    if (!L.length) return [0, 0];
    const a = this.anchorY();
    const first = L[0].el, last = L[L.length - 1].el;
    return [a - (last.offsetTop + last.offsetHeight / 2), a - (first.offsetTop + first.offsetHeight / 2) + this.el.clientHeight * 0.12];
  },
  positions(animate = true) {
    if (!this.isSynced() || !this.el || !this.visible()) return;
    const L = this.lines;
    const ai = this.active >= 0 ? this.active : 0;
    const a = L[ai];
    if (!a || !a.el) return;
    this.baseShift = this.anchorY() - (a.el.offsetTop + a.el.offsetHeight / 2);
    if (this.free && this.freeShift == null) this.freeShift = this.baseShift;
    const shift = this.free ? this.freeShift : this.baseShift;
    const maxBlur = clamp(settings.blur, 0, 16);
    const preRoll = this.active < 0;
    for (let k = 0; k < L.length; k++) {
      const el = L[k].el; if (!el) continue;
      const d = k - ai, ad = Math.abs(d);
      const delay = animate && !this.free ? (d < -1 ? 0 : Math.min(d + 1, 10) * 45) : 0;
      let blur = 0, op;
      if (k === ai && !preRoll) op = 1;
      else if (this.free) op = 0.78;
      else {
        blur = (preRoll && k === 0) || ad > 9 ? 0 : Math.min(maxBlur, ad * maxBlur / 3);
        op = preRoll && k === 0 ? 0.72 : ad === 1 ? 0.5 : ad === 2 ? 0.4 : ad <= 4 ? 0.32 : ad <= 8 ? 0.24 : 0.16;
      }
      const s = el.style;
      s.setProperty('--shift', shift.toFixed(1) + 'px');
      s.setProperty('--delay', delay + 'ms');
      s.setProperty('--b', blur.toFixed(2) + 'px');
      s.setProperty('--o', op);
    }
    const credit = $('.lyr-credit', this.el);
    if (credit) { credit.style.transform = `translate3d(0,${shift.toFixed(1)}px,0)`; credit.style.transition = animate && !this.free ? 'transform .95s var(--spring) 480ms' : 'none'; }
  },
  schedulePositions() {
    if (this.posQueued) return;
    this.posQueued = true;
    requestAnimationFrame(() => { this.posQueued = false; this.positions(false); });
  },

  /* ---------- parmakla gezinme ---------- */
  enterFree() {
    if (!this.free || this.freeShift == null) { this.free = true; this.freeShift = this.baseShift; this.el.classList.add('free'); }
    this.el.classList.add('scrolling');
    clearTimeout(this.freeTimer);
  },
  armReturn() { clearTimeout(this.freeTimer); this.freeTimer = setTimeout(() => this.exitFree(), 2800); },
  exitFree() { this.free = false; this.el.classList.remove('free', 'scrolling'); this.positions(true); },
  onPointerDown(e) {
    if (!this.isSynced()) return;
    this.drag = { id: e.pointerId, y: e.clientY, start: this.free && this.freeShift != null ? this.freeShift : this.baseShift, moved: false };
    const move = ev => {
      if (!this.drag || ev.pointerId !== this.drag.id) return;
      const dy = ev.clientY - this.drag.y;
      if (!this.drag.moved && Math.abs(dy) < 8) return;
      if (!this.drag.moved) { this.drag.moved = true; this.enterFree(); try { this.el.setPointerCapture(ev.pointerId); } catch (err) { /* yok say */ } }
      const [min, max] = this.bounds();
      this.freeShift = clamp(this.drag.start + dy, min - 60, max + 60);
      this.schedulePositions();
    };
    const up = ev => {
      if (!this.drag || ev.pointerId !== this.drag.id) return;
      if (this.drag.moved) {
        this.suppressClick = true; setTimeout(() => { this.suppressClick = false; }, 80);
        const [min, max] = this.bounds();
        this.freeShift = clamp(this.freeShift, min, max);
        this.el.classList.remove('scrolling');
        this.positions(false);
        this.armReturn();
      }
      this.drag = null;
      this.el.removeEventListener('pointermove', move);
      this.el.removeEventListener('pointerup', up);
      this.el.removeEventListener('pointercancel', up);
    };
    this.el.addEventListener('pointermove', move);
    this.el.addEventListener('pointerup', up);
    this.el.addEventListener('pointercancel', up);
  },
  onClick(e) {
    const btn = e.target.closest('[data-act]');
    if (btn) { if (btn.dataset.act === 'retry') this.retry(); return; }
    if (this.suppressClick) return;
    const lineEl = e.target.closest('.lyr-line');
    if (!lineEl || !this.isSynced()) return;
    const ln = this.lines[+lineEl.dataset.i];
    if (!ln) return;
    const target = ln.start - this.offset + 0.01;
    this.free = false; this.el.classList.remove('free', 'scrolling');
    Native.seek(Math.max(0, target));
    Clock.set(Math.max(0, target), Clock.playing, Clock.speed);
    this.tick(true);
  },
  nudge(d) {
    if (!this.isSynced()) return;
    this.offset = Math.round((this.offset + d) * 100) / 100;
    Offsets.put(this.key, this.offset);
    this.tick(true);
    emit('offset', this.offset);
  },
  /** Küçük görünümler için: o anki satır numarası. */
  indexAt(t) { return this.isSynced() ? this.findIndex(t + this.offset) : -1; }
};

/* ---------- tek satırlık karaoke (çubuk ve kart) ---------- */
class LineView {
  constructor(el, { next = false, tr = false } = {}) { this.el = el; this.next = next; this.tr = tr; this.idx = -3; this.words = null; this.wEls = []; this.key = null; this.trV = -1; }
  reset() { this.idx = -3; this.key = null; this.el.textContent = ''; this.words = null; this.wEls = []; }
  tick() {
    if (!Lyrics.isSynced()) { if (this.idx !== -3) this.reset(); return false; }
    const t = Clock.time() + Lyrics.offset;
    const i = Lyrics.findIndex(t);
    if (i !== this.idx || this.key !== Lyrics.track || this.trV !== Lyrics.trVersion) this.render(i);
    const W = this.words;
    if (W) {
      for (let k = 0; k < W.length; k++) {
        const w = W[k];
        const p = clamp((t - w.s) / Math.max(0.05, w.e - w.s), 0, 1);
        if (Math.abs(p - w.lp) > 0.004 || (p === 1 && w.lp !== 1) || (p === 0 && w.lp !== 0)) {
          const el = this.wEls[k];
          if (!el) continue;
          el.style.setProperty('--p', (p * 100).toFixed(1));
          w.lp = p;
          if ((p > 0) !== w.on) { w.on = p > 0; el.classList.toggle('on', w.on); }
        }
      }
    }
    return true;
  }
  render(i) {
    this.idx = i; this.key = Lyrics.track; this.trV = Lyrics.trVersion;
    const L = Lyrics.lines, ln = L[i];
    let cur = '', from = i + 1, tr = '';
    this.words = null;
    if (!ln) {
      const fi = L.findIndex(l => l.type === 'line');
      if (fi >= 0) { cur = `<div class="lv-cur pre">${esc(L[fi].text)}</div>`; from = fi + 1; }
    } else if (ln.type === 'dots') {
      cur = '<div class="lv-cur lv-dots"><i></i><i></i><i></i></div>';
    } else {
      const join = CJK.test(ln.text) && !/\s/.test(ln.text) ? '' : ' ';
      const len = ln.text.length, size = len > 84 ? ' xl' : len > 46 ? ' long' : '';
      cur = `<div class="lv-cur${size}">${ln.words.map(w => `<span class="w">${esc(w.text)}</span>`).join(join)}</div>`;
      this.words = ln.words.map(w => ({ s: w.s, e: w.e, lp: -1, on: false }));
      const tx = this.tr && settings.translate && Lyrics.trMap && Lyrics.trMap.get(ln.text);
      if (tx && tx.trim().toLowerCase() !== ln.text.trim().toLowerCase()) tr = `<div class="lv-tr">${esc(tx)}</div>`;
    }
    let nx = '';
    if (this.next) {
      const n = L.slice(Math.max(0, from)).find(l => l.type === 'line');
      if (n) nx = `<div class="lv-next">${esc(n.text)}</div>`;
    }
    this.el.innerHTML = cur || nx ? `<div class="lv">${cur}${tr}${nx}</div>` : '';
    this.wEls = this.words ? Array.from(this.el.querySelectorAll('.lv-cur .w')) : [];
  }
}

/* ---------- Türkçe çeviri (Google Çeviri, Java üzerinden) ---------- */
const Translate = {
  reqId: 0, state: '',
  onlyInterjections(text) {
    const words = text.replace(/[(),.!?;:…"“”’']/g, ' ').split(/[\s]+/).filter(Boolean);
    return words.length > 0 && words.every(w => INTERJ.test(w));
  },
  clean(text, lang) {
    let s = String(text).replace(/\(([^)]*)\)/g, (m, inner) => (this.onlyInterjections(inner) ? ' ' : m)).replace(/\s+/g, ' ').trim();
    if (lang === 'en') for (const [rx, to] of SLANG) s = s.replace(rx, to);
    return s.replace(/’/g, "'");
  },
  heuristicLang(text) {
    if (/[ğşıİĞŞ]/.test(text)) return 'tr';
    if (/[぀-ヿ]/.test(text)) return 'ja';
    if (/[가-힯]/.test(text)) return 'ko';
    if (/[Ѐ-ӿ]/.test(text)) return 'ru';
    if (/[؀-ۿ]/.test(text)) return 'ar';
    if (/[ñ¿¡]/.test(text)) return 'es';
    if (/[äöüß]/.test(text) && !/[çğış]/.test(text)) return 'de';
    if (/[àâçéèêëîïôûùüÿœ]/.test(text)) return 'fr';
    return 'en';
  },
  async gtOne(q) {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=tr&dt=t&q=${encodeURIComponent(q)}`;
    const r = await Net.get(url, 30 * 86400, 20000);
    if (r.status !== 200) throw new Error('http ' + r.status);
    const data = JSON.parse(r.body);
    const text = (Array.isArray(data) && Array.isArray(data[0]) ? data[0] : []).map(seg => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : '')).join('');
    return { text, lang: typeof data[2] === 'string' ? data[2].split('-')[0] : '' };
  },
  async translate(texts) {
    const chunks = [];
    let cur = [];
    for (const t of texts) {
      if (cur.length && encodeURIComponent([...cur, t].join('\n')).length > 1500) { chunks.push(cur); cur = []; }
      cur.push(String(t));
    }
    if (cur.length) chunks.push(cur);
    let lang = '';
    const parts = await Promise.all(chunks.map(async c => {
      const r = await this.gtOne(c.join('\n'));
      lang = lang || r.lang;
      const out = r.text.split('\n').map(s => s.trim());
      if (out.length === c.length) return out;
      return Promise.all(c.map(line => this.gtOne(line).then(x => x.text.trim()).catch(() => '')));
    }));
    return { lines: parts.flat(), lang };
  },
  setState(s) { this.state = s; emit('tr-state', s); },
  strip() {
    this.reqId++;
    Lyrics.trMap = null; Lyrics.trVersion = (Lyrics.trVersion || 0) + 1;
    Lyrics.attachTr();
    this.setState('');
  },
  async apply() {
    if (!settings.translate) { if (Lyrics.trMap) this.strip(); return; }
    const plain = Lyrics.state === 'plain' && Lyrics.data && Lyrics.data.plain;
    if (!Lyrics.isSynced() && !plain) return;
    const req = ++this.reqId;
    const track = Lyrics.track;
    const texts = plain
      ? Lyrics.data.plain.split('\n').map(s => s.trim()).filter(Boolean)
      : Lyrics.lines.filter(l => l.type === 'line' && l.text.trim()).map(l => l.text);
    const sample = texts.join('\n').slice(0, 2000);
    const lang = this.heuristicLang(sample);
    if (lang === 'tr') { this.setState('Sözler zaten Türkçe'); return; }
    const seen = new Set(), todo = [];
    for (const t of texts) {
      if (seen.has(t)) continue;
      seen.add(t);
      if (this.onlyInterjections(t)) continue;
      todo.push(t);
    }
    if (!todo.length) { this.setState('Çevrilecek bir şey yok'); return; }
    this.setState('Çevriliyor…');
    try {
      const res = await this.translate(todo.map(t => this.clean(t, lang)));
      if (req !== this.reqId || Lyrics.track !== track) return;
      const map = new Map();
      todo.forEach((t, i) => { const x = (res.lines[i] || '').trim(); if (x) map.set(t, x); });
      if (res.lang === 'tr') { this.setState('Sözler zaten Türkçe'); return; }
      Lyrics.trMap = map; Lyrics.trVersion = (Lyrics.trVersion || 0) + 1;
      Lyrics.attachTr();
      this.setState(`${(res.lang || '?').toUpperCase()} → TR`);
    } catch (e) {
      if (req === this.reqId) this.setState('Çeviri yapılamadı');
    }
  }
};

