import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const M = require("../lib.js");
const near = (g, w, t, m) => assert.ok(Math.abs(g - w) <= t, `${m || ""} got ${g}, wanted ${w} ± ${t}`);

test("reading a formula", () => {
  assert.deepEqual(M.parseFormula("H2O").counts, { H: 2, O: 1 });
  assert.equal(M.parseFormula("H2O").molarMass, 18);
  assert.equal(M.parseFormula("CO2").molarMass, 44);
  assert.equal(M.parseFormula("NaCl").molarMass, 58.5);
  assert.equal(M.parseFormula("H2SO4").molarMass, 98);
  assert.equal(M.parseFormula("CaCO3").molarMass, 100);
});

test("brackets are multiplied out", () => {
  assert.deepEqual(M.parseFormula("Ca(OH)2").counts, { Ca: 1, O: 2, H: 2 });
  assert.equal(M.parseFormula("Ca(OH)2").molarMass, 74);
  assert.equal(M.parseFormula("Al2(SO4)3").molarMass, 342);
  assert.deepEqual(M.parseFormula("Al2(SO4)3").counts, { Al: 2, S: 3, O: 12 });
});

test("a formula with water of crystallisation", () => {
  const c = M.parseFormula("CuSO4.5H2O");
  assert.equal(c.ok, true);
  near(c.molarMass, 249.5, 0.6, "about 249.5 g/mol");
  assert.equal(c.counts.H, 10);
});

test("formulas it cannot read are refused with a reason", () => {
  assert.equal(M.parseFormula("").ok, false);
  assert.match(M.parseFormula("Xx2").reason, /not in my table/);
  assert.match(M.parseFormula("Ca(OH2").reason, /bracket/);
  assert.equal(M.parseFormula("H2O)").ok, false);
  assert.equal(M.parseFormula("2H2O").ok, false, "a leading number is not part of the formula");
});

test("moles from a mass", () => {
  const r = M.molesFromMass(36, "H2O");
  near(r.moles, 2, 1e-12, "36 g of water is 2 mol");
  near(M.molesFromMass(4, "NaOH").moles, 0.1, 1e-12);
  assert.equal(M.molesFromMass(-1, "H2O").ok, false);
});

test("mass from moles", () => {
  near(M.massFromMoles(0.5, "NaCl").mass, 29.25, 1e-12);
  near(M.massFromMoles(2, "CO2").mass, 88, 1e-12);
});

test("concentration in mol per dm3", () => {
  const c = M.concentration(0.5, 250);
  near(c.concentration, 2, 1e-12, "0.5 mol in 250 cm3 is 2 mol/dm3");
  assert.equal(M.concentration(1, 0).ok, false);
});

test("dilution", () => {
  const d = M.dilute(2, 50, 0.5);
  near(d.finalVolumeCm3, 200, 1e-9);
  near(d.waterToAddCm3, 150, 1e-9);
  assert.equal(M.dilute(1, 50, 2).ok, false, "cannot dilute to something stronger");
});

test("gas volume at STP", () => {
  near(M.gasVolume(1).volumeDm3, 22.4, 1e-12);
  near(M.gasVolume(0.25).volumeCm3, 5600, 1e-9);
});

test("the page loads the same library the tests run", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const lib = readFileSync(new URL("../lib.js", import.meta.url), "utf8");
  assert.match(html, /<script src="lib\.js"><\/script>/);
  assert.match(lib, /root\.MoleLib = api/);
  for (const fn of ["molesFromMass", "concentration", "dilute", "gasVolume"]) {
    assert.match(html, new RegExp("MoleLib\\." + fn + "\\("), `page never calls MoleLib.${fn}`);
  }
  assert.match(html, /Amer Karim/);
});
