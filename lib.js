(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MoleLib = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function fin(x) { return typeof x === 'number' && isFinite(x); }

  // Relative atomic masses as the Thanawiya chemistry sheet gives them.
  var ATOMS = {
    H: 1, He: 4, Li: 7, Be: 9, B: 11, C: 12, N: 14, O: 16, F: 19, Ne: 20,
    Na: 23, Mg: 24, Al: 27, Si: 28, P: 31, S: 32, Cl: 35.5, Ar: 40, K: 39,
    Ca: 40, Fe: 56, Cu: 63.5, Zn: 65, Br: 80, Ag: 108, I: 127, Ba: 137, Pb: 207,
    Mn: 55, Cr: 52, Ni: 59, Sn: 119, Hg: 201
  };

  // Read a formula such as H2SO4, Ca(OH)2, Al2(SO4)3 or CuSO4.5H2O and add up its mass.
  function parseFormula(text) {
    var s = String(text).replace(/\s+/g, '');
    if (!s) return { ok: false, reason: 'Type a formula, for example H2SO4.' };
    var pos = 0, counts = {}, hydrate = null;
    var dot = s.indexOf('.');
    if (dot > 0) { hydrate = s.slice(dot + 1); s = s.slice(0, dot); }
    function fail(msg) { return { ok: false, reason: msg }; }
    function readNumber() {
      var start = pos;
      while (pos < s.length && /[0-9]/.test(s.charAt(pos))) pos++;
      return pos > start ? Number(s.slice(start, pos)) : 1;
    }
    function readGroup() {
      var local = {};
      while (pos < s.length && s.charAt(pos) !== ')') {
        var ch = s.charAt(pos);
        if (ch === '(') {
          pos++;
          var inner = readGroup();
          if (!inner.ok) return inner;
          if (s.charAt(pos) !== ')') return fail('A bracket is never closed.');
          pos++;
          var mult = readNumber();
          Object.keys(inner.counts).forEach(function (k) { local[k] = (local[k] || 0) + inner.counts[k] * mult; });
          continue;
        }
        var m = /^([A-Z][a-z]?)/.exec(s.slice(pos));
        if (!m) return fail('I cannot read "' + ch + '" in ' + s + '.');
        var sym = m[1];
        if (!ATOMS[sym]) return fail('The element ' + sym + ' is not in my table.');
        pos += sym.length;
        var n = readNumber();
        local[sym] = (local[sym] || 0) + n;
      }
      return { ok: true, counts: local };
    }
    var res = readGroup();
    if (!res.ok) return res;
    if (pos !== s.length) return fail('There is something left over at "' + s.slice(pos) + '".');
    counts = res.counts;
    if (hydrate !== null) {
      // the part after the dot is a number of water molecules and the water itself, as in 5H2O
      var hm = /^(\d*)(.+)$/.exec(hydrate);
      if (!hm) return fail('After the dot, write how many and of what, as in 5H2O.');
      var mult = hm[1] ? Number(hm[1]) : 1;
      var h = parseFormula(hm[2]);
      if (!h.ok) return { ok: false, reason: 'After the dot: ' + h.reason };
      Object.keys(h.counts).forEach(function (k) { counts[k] = (counts[k] || 0) + h.counts[k] * mult; });
    }
    var mass = 0;
    Object.keys(counts).forEach(function (k) { mass += ATOMS[k] * counts[k]; });
    return { ok: true, counts: counts, molarMass: Math.round(mass * 1000) / 1000, text: s + (hydrate ? '.' + hydrate : '') };
  }

  function molarMass(text) {
    var p = parseFormula(text);
    if (!p.ok) return p;
    return { ok: true, molarMass: p.molarMass, counts: p.counts };
  }

  // n = m / M
  function molesFromMass(massG, formula) {
    if (!fin(massG) || massG < 0) return { ok: false, reason: 'The mass must be zero or more grams.' };
    var m = molarMass(formula);
    if (!m.ok) return m;
    return { ok: true, moles: massG / m.molarMass, molarMass: m.molarMass, mass: massG };
  }

  function massFromMoles(moles, formula) {
    if (!fin(moles) || moles < 0) return { ok: false, reason: 'The number of moles must be zero or more.' };
    var m = molarMass(formula);
    if (!m.ok) return m;
    return { ok: true, mass: moles * m.molarMass, molarMass: m.molarMass };
  }

  // c = n / V with V in cm3 (so c is mol/dm3)
  function concentration(moles, volumeCm3) {
    if (!fin(moles) || moles < 0) return { ok: false, reason: 'The number of moles must be zero or more.' };
    if (!fin(volumeCm3) || volumeCm3 <= 0) return { ok: false, reason: 'The volume must be more than zero cm3.' };
    var v = volumeCm3 / 1000;
    return { ok: true, concentration: moles / v, volumeDm3: v };
  }

  // C1 V1 = C2 V2, solving for the volume of water to add
  function dilute(c1, v1Cm3, c2) {
    if (!fin(c1) || c1 <= 0) return { ok: false, reason: 'The starting concentration must be more than zero.' };
    if (!fin(v1Cm3) || v1Cm3 <= 0) return { ok: false, reason: 'The starting volume must be more than zero cm3.' };
    if (!fin(c2) || c2 <= 0) return { ok: false, reason: 'The wanted concentration must be more than zero.' };
    if (c2 > c1) return { ok: false, reason: 'Diluting cannot make a solution stronger.' };
    var v2 = c1 * v1Cm3 / c2;
    return { ok: true, finalVolumeCm3: v2, waterToAddCm3: v2 - v1Cm3 };
  }

  // One mole of gas occupies 22.4 dm3 at STP
  function gasVolume(moles) {
    if (!fin(moles) || moles < 0) return { ok: false, reason: 'The number of moles must be zero or more.' };
    return { ok: true, volumeDm3: moles * 22.4, volumeCm3: moles * 22400 };
  }

  function fmt(v, dp) {
    if (!fin(v)) return '—';
    var p = Math.pow(10, dp === undefined ? 3 : dp);
    var r = Math.round(v * p) / p;
    return String(Object.is(r, -0) ? 0 : r);
  }

  return { ATOMS: ATOMS, parseFormula: parseFormula, molarMass: molarMass, molesFromMass: molesFromMass, massFromMoles: massFromMoles, concentration: concentration, dilute: dilute, gasVolume: gasVolume, fmt: fmt };
});
