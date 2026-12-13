// PAUSED 2026-12-13. Do not import or call this module. The read-aloud socket it talks to is
// not a supported service and the rights to its output are not verified. It is kept only as a
// record of what was tried. Restore narration only with a supported engine with verified rights,
// wired through the server, never from the browser.
// Microsoft Edge read-aloud speech client (keyless Egyptian + multilingual voices).
// Runs inside the Cloudflare Worker: the browser cannot open this socket itself.
// Token algorithm ported from the edge-tts reference implementation and verified
// against it byte for byte. The endpoint is undocumented and Microsoft rotates the
// token scheme, so callers must handle failure and fall back to another engine.
// Sec-MS-GEC token (v2) for Microsoft's read-aloud endpoint.
// Ported from the edge-tts reference implementation; verified against it.
const M = 0xFFFFFFFF;
const u = (x) => x >>> 0;
const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;
const rol16 = (x) => (((x & M) << 16) | ((x & M) >>> 16)) >>> 0;
const imul = (a, b) => Math.imul(a >>> 0, b >>> 0) >>> 0;

const SHA256_INITIAL = [0x6A09E667, 0xBB67AE85, 0x3C6EF372, 0xA54FF53A, 0x510E527F, 0x9B05688C, 0x1F83D9AB, 0x5BE0CD19];
const SHA256_STATE = [0xFD9FBEA2, 0x91243CE7, 0xBE499094, 0xCD2E1E0A, 0x6C006F49, 0x04BD35AB, 0xFEB0A7E4, 0x03EFFBD2];
const SHA256_SCHEDULE = [0xEB24BF9E, 0x1558691F, 0xA0C09EE2, 0x0CFA32BA, 0xA622EE8C, 0xD1DD9491, 0xC0DD25A0, 0xF9E70AB6, 0xF0C31573, 0x7058CE4E, 0x7188E606, 0x00E5AB33, 0xD258B060, 0x72766564];
const SHA256_ROUND_CONSTANTS = [0x428A2F98, 0x71374491, 0xB5C0FBCF, 0xE9B5DBA5, 0x3956C25B, 0x59F111F1, 0x923F82A4, 0xAB1C5ED5, 0xD807AA98, 0x12835B01, 0x243185BE, 0x550C7DC3, 0x72BE5D74, 0x80DEB1FE, 0x9BDC06A7, 0xC19BF174, 0xE49B69C1, 0xEFBE4786, 0x0FC19DC6, 0x240CA1CC, 0x2DE92C6F, 0x4A7484AA, 0x5CB0A9DC, 0x76F988DA, 0x983E5152, 0xA831C66D, 0xB00327C8, 0xBF597FC7, 0xC6E00BF3, 0xD5A79147, 0x06CA6351, 0x14292967, 0x27B70A85, 0x2E1B2138, 0x4D2C6DFC, 0x53380D13, 0x650A7354, 0x766A0ABB, 0x81C2C92E, 0x92722C85, 0xA2BFE8A1, 0xA81A664B, 0xC24B8B70, 0xC76C51A3, 0xD192E819, 0xD6990624, 0xF40E3585, 0x106AA070, 0x19A4C116, 0x1E376C08, 0x2748774C, 0x34B0BCB5, 0x391C0CB3, 0x4ED8AA4A, 0x5B9CCA4F, 0x682E6FF3, 0x748F82EE, 0x78A5636F, 0x84C87814, 0x8CC70208, 0x90BEFFFA, 0xA4506CEB, 0xBEF9A3F7, 0xC67178F2];
const SHA256_SIGMA0_ADJUSTMENT = 94112640;
const SHA256_SIGMA1_ADJUSTMENT = 758464;
const SHA256_ADJUSTMENT = 3386640039;
const CS64_FACTOR = 2190031155;
const CS64_ADJUSTMENT0 = 4076407578;
const CS64_ADJUSTMENT1 = 186253312;
const CS64_COEFFICIENTS = [[0xE82E91B1, 0xB32700D0], [0x44DE24C6, 0x88DFF51D], [0x3BEB65BC, 0x29514038], [0xC89C5933, 0xB328CBDF], [0x8D1EC211, 0xD405B4D5], [0x314EF5D5, 0x26E55F3C], [0xE92491B1, 0x607801C6], [0xF0A5B9D5, 0x82B2C1FB], [0x06064CF3, 0xFA51A3DA], [0xDA79FA60, 0x207CC464], [0xBED20560, 0x3C3C74F3], [0x89F9C9F8, 0xD2D14B61], [0x35FA38C6, 0xBB04A2C1], [0xCB49E3C6, 0xC5626167]];

const sigma0 = (v) => (rotr(v, 7) ^ rotr(v, 18) ^ (v >>> 3)) >>> 0;
const sigma1 = (v) => (rotr(v, 17) ^ rotr(v, 19) ^ (v >>> 10)) >>> 0;

function expandSchedule(words, start = 16) {
  for (let i = start; i < 64; i++) {
    const s1 = sigma1(words[i - 2]);
    const s0 = sigma0(words[i - 15]);
    words.push((s1 + words[i - 7] + s0 + words[i - 16]) >>> 0);
  }
}

function rounds(state, words, firstRound) {
  let [a, b, c, d, e, f, g, h] = state;
  const K = firstRound === 14 ? SHA256_BLOCK_CONSTANTS : SHA256_ROUND_CONSTANTS;
  for (let i = firstRound; i < 64; i++) {
    const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
    const ch = (g ^ (e & (f ^ g))) >>> 0;
    const t1 = (h + S1 + ch + K[i] + words[i]) >>> 0;
    const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
    const maj = ((a & b) | (c & (a | b))) >>> 0;
    const t2 = (S0 + maj) >>> 0;
    h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
  }
  return [a, b, c, d, e, f, g, h];
}

function sha256Init(data) {
  const words = new Array(14).fill(0);
  words.push(((data[0] << 16) | (data[1] << 8) | data[2]) >>> 0);
  words.push(((data[3] << 24) | (data[4] << 16) | (data[5] << 8) | data[6]) >>> 0);
  for (let i = 16; i < 30; i++) {
    let value = SHA256_SCHEDULE[i - 16];
    if (i - 2 >= 14) value = (value + ((i === 16 ? (sigma1(words[i - 2]) ^ SHA256_SIGMA1_ADJUSTMENT) : sigma1(words[i - 2])) >>> 0)) >>> 0;
    if (i - 7 >= 14) value = (value + words[i - 7]) >>> 0;
    if (i - 15 >= 14) value = (value + ((i === 29 ? (sigma0(words[i - 15]) ^ SHA256_SIGMA0_ADJUSTMENT) : sigma0(words[i - 15])) >>> 0)) >>> 0;
    words.push(value >>> 0);
  }
  words.push((sigma1(words[28]) + words[23] + sigma0(words[15]) + words[14] + SHA256_ADJUSTMENT - SHA256_ROUND_CONSTANTS[14]) >>> 0);
  expandSchedule(words, 31);
  const working = rounds(SHA256_STATE, words, 14);
  return working.map((x, i) => (x + SHA256_INITIAL[i]) >>> 0);
}

function sha256Digest(data) {
  if (data.length < 7) throw new Error('token salt must be at least 7 bytes');
  const body = data.subarray(7);
  const length = 57 + data.length;
  const padLen = (((55 - length) % 64) + 64) % 64;
  const padded = new Uint8Array(body.length + 1 + padLen + 8);
  padded.set(body, 0);
  padded[body.length] = 0x80;
  const bitLen = length * 8;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 8, Math.floor(bitLen / 4294967296));
  dv.setUint32(padded.length - 4, bitLen >>> 0);
  let state = sha256Init(data);
  for (let off = 0; off < padded.length; off += 64) {
    const words = [];
    for (let i = 0; i < 16; i++) words.push(dv.getUint32(off + i * 4));
    expandSchedule(words);
    const working = rounds(state, words, 0);
    state = state.map((x, i) => (x + working[i]) >>> 0);
  }
  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  state.forEach((v, i) => odv.setUint32(i * 4, v));
  return out;
}

function wordsLe4Even(data) {
  const padded = new Uint8Array(data.length + ((4 - (data.length % 4)) % 4));
  padded.set(data, 0);
  const words = [];
  const dv = new DataView(padded.buffer);
  for (let i = 0; i < padded.length; i += 4) words.push(dv.getUint32(i, true));
  if (words.length % 2) words.push(0);
  return words;
}

function cs64Digest(data, digest) {
  const dv = new DataView(digest.buffer, digest.byteOffset, digest.byteLength);
  let keyA = (dv.getUint32(0, true) | 1) >>> 0;
  let keyB = (dv.getUint32(4, true) | 1) >>> 0;
  const factors = [imul(keyA, CS64_FACTOR), imul(keyB, CS64_FACTOR)];
  const terms = CS64_COEFFICIENTS.map(([coefficient], index) => imul(coefficient, factors[index % 2]));
  const offsets = CS64_COEFFICIENTS.map(([, offset]) => offset >>> 0);

  const src = new Uint8Array(data.length + 1);
  src[0] = 0;
  src.set(data, 1);
  const words = wordsLe4Even(src);
  words.forEach((word, index) => {
    let term = imul(word, index % 2 === 0 ? keyA : keyB);
    let offset = imul(rol16(word), index % 2 === 0 ? 0xEF0569FB : 0xC31713DB);
    if (index === 0) {
      term = (term + imul(CS64_ADJUSTMENT0, factors[0])) >>> 0;
      offset = (offset + CS64_ADJUSTMENT1) >>> 0;
    }
    terms.push(term >>> 0);
    offsets.push(offset >>> 0);
  });

  let swapAcc = 0, swapLast = 0, state = 0, acc = 0;
  for (let i = 0; i < terms.length; i += 2) {
    const x = terms[i], y = terms[i + 1];
    let t = rol16((offsets[i] + x) >>> 0);
    let q = imul(t, 0x76F50F34);
    swapAcc = (swapAcc + ((imul(rol16(q), 0xC3EFEA97) + q) >>> 0)) >>> 0;
    t = rol16((offsets[i + 1] + y) >>> 0);
    q = imul(t, 0x1881CE3C);
    swapLast = (imul(rol16(q), 0x35BD1EC9) + q) >>> 0;
    swapAcc = (swapAcc + swapLast) >>> 0;

    state = (imul(state, keyA) + x) >>> 0;
    state = imul(rol16(state), 0xCF98B111);
    state = imul(rol16(state), 0x87085B9F);
    state = imul(rol16(state), 0x12CEB96D);
    state = imul(rol16(state), 0x257E1D83);
    acc = (acc + state) >>> 0;
    t = (imul(state, keyB) + y) >>> 0;
    t = imul(rol16(t), 0xA27416F5);
    t = imul(rol16(t), 0xD38396FF);
    state = imul(rol16(imul(rol16(t), 0x7C932B89)), 0xBFA49F69);
    acc = (acc + state) >>> 0;
  }
  return [(swapLast ^ state) >>> 0, (swapAcc ^ acc) >>> 0];
}

const hex8le = (v) => {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, v >>> 0, true);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
};

const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const SEC_MS_GEC_VERSION = '2-143.0.3650.75';

function secMsGec(unixTimestamp) {
  const now = unixTimestamp == null ? Date.now() / 1000 : unixTimestamp;
  let ticks = now + 11644473600;
  ticks -= ticks % 300;
  ticks *= 1e9 / 100;
  const str = `${Math.round(ticks)}${TRUSTED_CLIENT_TOKEN}`;
  const bytes = new TextEncoder().encode(str);
  const digest = sha256Digest(bytes);
  const [a, b] = cs64Digest(bytes, digest);
  const cs64 = hex8le(a) + hex8le(b);
  const sha = [...digest].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `${cs64}-${sha}`;
}

const SHA256_BLOCK_CONSTANTS = [0x428A2F98, 0x71374491, 0xB5C0FBCF, 0xE9B5DBA5, 0x3956C25B, 0x59F111F1, 0x923F82A4, 0xAB1C5ED5, 0xD807AA98, 0x12835B01, 0x243185BE, 0x550C7DC3, 0x72BE5D74, 0x80DEB1FE, 0xC9DC06A7, 0xC19BF174, 0xE49B69C1, 0xEFBE4786, 0x0FC19DC6, 0x240CA1CC, 0x2DE92C6F, 0x4A7484AA, 0x5CB0A9DC, 0x76F988DA, 0x983E5152, 0xA831C66D, 0xB00327C8, 0xBF597FC7, 0xC6E00BF3, 0xD5A79147, 0x06CA6351, 0x14292967, 0x27B70A85, 0x2E1B2138, 0x4D2C6DFC, 0x53380D13, 0x650A7354, 0x766A0ABB, 0x81C2C92E, 0x92722C85, 0xA2BFE8A1, 0xA81A664B, 0xC24B8B70, 0xC76C51A3, 0xD192E819, 0xD6990624, 0xF40E3585, 0x106AA070, 0x19A4C116, 0x1E376C08, 0x2748774C, 0x34B0BCB5, 0x391C0CB3, 0x4ED8AA4A, 0x5B9CCA4F, 0x682E6FF3, 0x748F82EE, 0x78A5636F, 0x84C87814, 0x8CC70208, 0x90BEFFFA, 0xA4506CEB, 0xBEF9A3F7, 0xC67178F2];


const VOICE_RE = /^[a-z]{2,3}-[A-Z]{2}-[A-Za-z0-9]{2,20}Neural$/;

function hex32() {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function jsDateString() {
  // The service expects a JavaScript-style date, not an ISO one.
  return new Date().toUTCString().replace('GMT', 'GMT+0000 (Coordinated Universal Time)').replace(/,/g, '');
}

const BASE_HEADERS = {
  'Pragma': 'no-cache',
  'Cache-Control': 'no-cache',
  'Origin': 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0',
  'Accept-Encoding': 'gzip, deflate, br, zstd',
  'Accept-Language': 'en-US,en;q=0.9',
};

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Synthesise one short text (the service caps input at a few thousand characters).
async function synthesizeOnce(text, voice, { timeoutMs = 20000 } = {}) {
  if (!VOICE_RE.test(voice)) throw new Error('bad_voice');
  // Workers cannot fetch a wss:// URL; a websocket upgrade over https works.
  const url = 'https://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1'
    + '?TrustedClientToken=' + TRUSTED_CLIENT_TOKEN
    + '&Sec-MS-GEC=' + secMsGec()
    + '&Sec-MS-GEC-Version=' + SEC_MS_GEC_VERSION
    + '&ConnectionId=' + hex32();

  const res = await fetch(url, {
    headers: { ...BASE_HEADERS, 'Upgrade': 'websocket', 'Sec-WebSocket-Version': '13' },
  });
  const ws = res.webSocket;
  if (!ws) throw new Error('ws_refused_' + res.status);
  ws.accept();

  const chunks = [];
  const notes = [];
  let total = 0;
  let frames = 0;
  const done = new Promise((resolve, reject) => {
    const timer = setTimeout(() => { try { ws.close(); } catch (e) {} reject(new Error('timeout')); }, timeoutMs);
    ws.addEventListener('message', async (ev) => {
      if (typeof ev.data === 'string') {
        notes.push(ev.data.replace(/\r\n/g, '|').slice(0, 160));
        if (ev.data.indexOf('Path:turn.end') >= 0) {
          clearTimeout(timer);
          try { ws.close(); } catch (e) {}
          if (!total) return reject(new Error('empty_audio frames=' + frames + ' ' + notes.join(' // ').slice(0, 300)));
          const out = new Uint8Array(total);
          let o = 0;
          for (const c of chunks) { out.set(c, o); o += c.length; }
          resolve(out);
        }
        return;
      }
      frames++;
      let raw = ev.data;
      if (raw && typeof raw.arrayBuffer === 'function' && !(raw instanceof ArrayBuffer)) raw = await raw.arrayBuffer();
      const buf = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
      if (buf.length < 2) return;
      const hlen = (buf[0] << 8) | buf[1];
      const audio = buf.slice(2 + hlen);
      if (audio.length) { chunks.push(audio); total += audio.length; }
    });
    ws.addEventListener('error', (e) => { clearTimeout(timer); reject(new Error('ws_error ' + String((e && e.message) || ''))); });
    ws.addEventListener('close', () => { clearTimeout(timer); reject(new Error('ws_closed')); });
  });

  const ts = jsDateString();
  ws.send('X-Timestamp:' + ts + '\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n'
    + JSON.stringify({ context: { synthesis: { audio: { metadataoptions: { sentenceBoundaryEnabled: 'false', wordBoundaryEnabled: 'false' }, outputFormat: 'audio-24khz-48kbitrate-mono-mp3' } } } }));
  const ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>"
    + "<voice name='" + voice + "'><prosody pitch='+0Hz' rate='+0%' volume='+0%'>" + esc(text) + '</prosody></voice></speak>';
  await new Promise((r) => setTimeout(r, 60));
  ws.send('X-RequestId:' + hex32() + '\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:' + ts + 'Z\r\nPath:ssml\r\n\r\n' + ssml);

  return await done;
}

export const EGYPTIAN_VOICES = ['ar-EG-ShakirNeural', 'ar-EG-SalmaNeural'];


// The service occasionally ends a turn without audio; retry before giving up.
export async function synthesize(text, voice, opts = {}) {
  const attempts = opts.attempts || 5;
  let last = '';
  for (let i = 0; i < attempts; i++) {
    try {
      return await synthesizeOnce(text, voice, opts);
    } catch (e) {
      last = String((e && e.message) || e).slice(0, 160);
      if (/bad_voice/.test(last)) break;
      await new Promise((r) => setTimeout(r, 400 + i * 500));
    }
  }
  throw new Error(last || 'tts_failed');
}
