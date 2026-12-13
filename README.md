# Amer Karim — Mole and Solution Lab

The page is Arabic throughout: heading, labels, card captions, the working rows and every refusal message.
Formulas, symbols and units stay Latin, inside left-to-right spans.

The mole questions from the Thanawiya chemistry paper, worked from the formula
you type: molar mass, mass to moles, concentration, dilution, and the volume of
a gas at STP.

Live page: <https://amerkarim996.github.io/Amer-Karim-Mole-and-Solution-Lab/>

## What it does

- **Molar mass** from a formula, including brackets that multiply out
  (Al2(SO4)3 is 2 Al, 3 S, 12 O) and water of crystallisation (CuSO4.5H2O).
- **Moles from mass**: n = m / M, with the working shown.
- **Concentration**: c = n / V, with the volume converted from cm³ to dm³.
- **Dilution**: C₁V₁ = C₂V₂, giving the final volume and the water to add, and
  refusing a "dilution" that would make the solution stronger.
- **Gas volume**: one mole of any gas is 22.4 dm³ at STP.

Atomic masses are the ones on the Thanawiya sheet, including Cl 35.5 and Cu 63.5,
so a school answer matches what the mark scheme expects rather than a modern
value with four decimal places.

## What it does not do

It does not balance equations, find limiting reagents, or handle the mole ratio
between two substances; it works one substance at a time. It knows the 34
elements on the sheet, so a formula with anything else is refused with the name
of the element it does not know rather than a wrong mass.

## Why the numbers can be trusted

`lib.js` holds the parser and the formulas and is loaded by both the page and the
test suite. The suite checks plain formulas (H2O 18, CO2 44, NaCl 58.5, H2SO4
98, CaCO3 100), brackets (Ca(OH)2 74, Al2(SO4)3 342 with its atom counts), water
of crystallisation (CuSO4.5H2O about 249.5 with ten hydrogens), the refusals for
an unknown element, an unclosed bracket, a stray bracket and a leading number,
36 g of water being 2 mol, 0.5 mol of NaCl being 29.25 g, 0.5 mol in 250 cm³
being 2 mol/dm³, dilution from 2 mol/dm³ to 0.5 mol/dm³ giving 200 cm³ with
150 cm³ of water added, and the gas volume at STP.

## Run it

```sh
git clone https://github.com/amerkarim996/Amer-Karim-Mole-and-Solution-Lab.git
cd Amer-Karim-Mole-and-Solution-Lab
node --test        # 10 tests, Node 18 or newer
```

Open `index.html` in a browser. No build step, no network calls.

## Files

- `lib.js` — the formula parser, the atomic masses and every calculation (UMD: `require("./lib.js")` in Node, `MoleLib` in the browser).
- `index.html` — the page.
- `test/mole.test.mjs` — chemistry tests and page wiring.
- `.github/workflows/ci.yml` — runs the suite on Node 18, 20 and 22.

## Licence

MIT. See `LICENSE`.

Built by Amer Karim.
