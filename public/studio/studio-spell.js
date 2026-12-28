/* Word-list spelling check for the presentation studio.
 * The dictionary is MustafaLinux/arabic-words-list (MIT), 3,488,446 words,
 * shipped as a Bloom filter: 10 bits per word, 3 probes, ~3.2 MB gzipped.
 * This is a dictionary lookup, not grammar: a word it does not know is
 * reported as "not in the list", never as certainly wrong. */
(function (root) {
  'use strict';

  var SRC = 'data/ar-words.bloom.gz';
  var BITS_PER_WORD = 10;
  var WORDS = 3488446;
  var M = WORDS * BITS_PER_WORD;
  var SEED1 = 2166136261, SEED2 = 84696351;
  var ARABIC = /[\u0621-\u064A]/;
  var CLEAN = /[\u064B-\u0652\u0670\u0640]/g;
  var filter = null, loading = null;

  function fnv1a32(bytes, seed) {
    var h = seed >>> 0;
    for (var i = 0; i < bytes.length; i++) {
      h ^= bytes[i];
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function probes(word) {
    var bytes = new TextEncoder().encode(word);
    var h1 = fnv1a32(bytes, SEED1);
    var h2 = fnv1a32(bytes, SEED2) || 1;
    var out = [];
    for (var i = 1; i <= 3; i++) out.push((h1 + i * h2) % M);
    return out;
  }

  function has(word) {
    if (!filter) return true;
    var p = probes(word);
    for (var i = 0; i < p.length; i++) {
      if (!(filter[p[i] >> 3] & (1 << (p[i] & 7)))) return false;
    }
    return true;
  }

  function load() {
    if (filter) return Promise.resolve(true);
    if (loading) return loading;
    loading = fetch(SRC)
      .then(function (res) {
        if (!res.ok) throw new Error('words unavailable (' + res.status + ')');
        return res.arrayBuffer();
      })
      .then(function (buf) {
        if (typeof DecompressionStream === 'undefined') throw new Error('browser cannot unpack the word list');
        var stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
        return new Response(stream).arrayBuffer();
      })
      .then(function (raw) {
        filter = new Uint8Array(raw);
        return true;
      });
    return loading;
  }

  var PREFIXES = ['', 'و', 'ف', 'ب', 'ك', 'ل', 'س', 'ال', 'وال', 'بال', 'كال', 'فال', 'لل', 'ولل'];
  var SUFFIXES = ['', 'ه', 'ها', 'هم', 'هن', 'ك', 'كم', 'كن', 'ي', 'نا', 'ون', 'ين', 'ان', 'ات', 'ة', 'تين', 'يه', 'ية'];

  function known(word) {
    for (var i = 0; i < PREFIXES.length; i++) {
      var p = PREFIXES[i];
      if (p && word.indexOf(p) !== 0) continue;
      var stem = word.slice(p.length);
      if (stem.length < 2) continue;
      for (var j = 0; j < SUFFIXES.length; j++) {
        var s = SUFFIXES[j];
        if (s && stem.slice(-s.length) !== s) continue;
        var base = s ? stem.slice(0, -s.length) : stem;
        if (base.length < 2) continue;
        if (has(base) || has(stem)) return true;
      }
      if (has(stem)) return true;
    }
    return has(word);
  }

  function words(text) {
    var out = [];
    var clean = String(text || '').replace(CLEAN, '');
    var parts = clean.split(/[^\u0621-\u064A]+/);
    for (var i = 0; i < parts.length; i++) {
      var w = parts[i];
      if (w.length > 1 && ARABIC.test(w)) out.push(w);
    }
    return out;
  }

  function checkText(text) {
    var bad = [];
    var list = words(text);
    for (var i = 0; i < list.length; i++) {
      if (!known(list[i]) && bad.indexOf(list[i]) === -1) bad.push(list[i]);
    }
    return bad;
  }

  var FIELDS = { title: 'العنوان', subtitle: 'السطر التوضيحي', bullets: 'نقطة', table: 'الجدول', notes: 'ملاحظات الشريحة', callout: 'النص الجانبي', stats: 'الأرقام' };

  function scanDeck(deck) {
    var out = [];
    function scan(i, field, raw) {
      var bad = checkText(raw);
      bad.forEach(function (w) {
        out.push({ slide: i, field: field, level: 'warn', word: w,
          msg: 'شريحة ' + (i + 1) + ' (' + (FIELDS[field] || field) + '): «' + w + '» مش في القائمة' });
      });
    }
    (deck.slides || []).forEach(function (s, i) {
      scan(i, 'title', s.title); scan(i, 'subtitle', s.subtitle); scan(i, 'callout', s.callout);
      scan(i, 'notes', s.notes);
      (s.bullets || []).forEach(function (b) { scan(i, 'bullets', b); });
      if (s.table) {
        (s.table.head || []).forEach(function (h) { scan(i, 'table', h); });
        (s.table.rows || []).forEach(function (r) { (r || []).forEach(function (c) { scan(i, 'table', c); }); });
      }
      (s.stats || []).forEach(function (x) { if (x) { scan(i, 'stats', x.label); scan(i, 'stats', x.value); } });
    });
    return out;
  }

  var API = { load: load, has: has, known: known, words: words, checkText: checkText, scanDeck: scanDeck, WORDS: WORDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.StudioSpell = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
