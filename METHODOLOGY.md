# Methodology — what is real, what is modelled, and where each claim lives

This demo aims to be auditable: every claim it makes should trace to a definition,
a piece of code, a test, and a place in the UI. This document is that trace.

## Source versions (pinned)

| Item | Version / date | URL |
| --- | --- | --- |
| Syndrome Decoding with Hints (framing) — D'Achille, Esser, Kraus | IACR ePrint 2026/341 | <https://eprint.iacr.org/2026/341> |
| Information-Set Decoding with Hints — Horlemann, Puchinger, Renner, Schamberger, Wachter-Zeh. Studies known error locations, known error-free positions, and known subblock Hamming weights. | CBCrypto 2021, published 2022, pp. 60–83 | <https://doi.org/10.1007/978-3-030-98365-9_4> |
| Fault attack revealing **syndrome entries over the integers** (Hint-ISD's "perfect hints"). A different channel — cited, **not** implemented | Cayrel et al., Eurocrypt 2021 | — |
| Stern's algorithm | Stern 1989; Bernstein–Lange–Peters, PQCrypto 2008 | — |
| Classic McEliece (real params) | mceliece348864, NIST L1 | <https://classic.mceliece.org/> |
| HQC (real params) | HQC-1, NIST L1, sparse secret-vector weight ω = 67 | <https://pqc-hqc.org/doc/hqc_specifications_2026_10_12.pdf> (12 October 2026, Table 8) |

Abstracts re-checked 2026-08-01. Per 2026/341's own abstract, the Cayrel et al.
fault attack it builds on "exploits a fault injection attack to reveal syndrome
entries over the integers, referred to as perfect hints" — integer-valued
*syndrome* components, with the modular reduction suppressed. That is **not** the
channel this demo implements. What this demo implements is the **known error
locations** hint (the student reveals a coordinate of `e` already known to
be nonzero). The approximate panel models information about a block weight
when the exact count is uncertain. 2026/341 supplies the framing this demo visualises — hints recast the SDP
as soft-decision decoding, and adapted ISD interpolates from exponential toward
polynomial — and is cited for that, not as the source of the leakage oracle.

The PDFs were behind a browser challenge, so the work-factor estimator here is
presented as an **adaptation** calibrated against the demo's own solvers, not a
reproduction of either paper's formal analysis.

## Real vs modelled vs quoted

- **Executed.** The SDP instances, syndromes, and both ISD attacks (Prange and
  Stern) run in the browser and each reported candidate is checked against `H·e = s` and the weight bound.
- **Estimated.** The work-factor curves are closed-form models, calibrated to the
  real solvers' operation counts (see calibration below).
- **Quoted.** Real McEliece/HQC parameters are cited facts; the browser attacks
  only the small toys.
- **Adapted.** A perfect hint is a direct error-coordinate reveal (2021/279's
  known-error-locations hint), and the slider always leaks *informative* support
  coordinates, so the "≈ w hints" bound is that leakage model's best case.

## Claim → source → code → test → UI

| Claim | Basis | Code | Test | UI |
| --- | --- | --- | --- | --- |
| `s = H·e` over F₂; each syndrome bit is a parity | definition | `sdp/gf2.ts` `matVec` | `gf2.test.ts`, `instance.test.ts` (Hamming KATs) | Primer card |
| Prange checks any returned candidate against the syndrome and weight bound | Prange ISD | `sdp/isd.ts` `runAttack` | `isd.test.ts` | Attack panel |
| Stern uses a birthday/collision search. The chart compares its modelled work with Prange for the displayed instance and hint count | Stern 1989 | `sdp/stern.ts` `runStern` | `stern.test.ts` (Hamming known-answer tests and a concrete work comparison) | Attack panel + selector |
| Only Prange & Stern are implemented (MMT/BJMM named) | scope | `sdp/stern.ts` `// [extension] point` | — | Explainer, FAQ, caveats |
| Perfect hint shrinks the instance (shared reduction) | known-error-locations hint, ePrint 2021/279 (adapted) | `sdp/isd.ts` `reduceWithHints`/`reconstruct` | `adversarial.test.ts` (round-trip) | Hint slider |
| Work slides exponential → polynomial; ≈ w hints to poly | this model | `sdp/workfactor.ts` `workCurve`, `hintsToPolynomial` | `workfactor.test.ts` | Curve card |
| The Stern estimate can be lower. The estimates agree when the model uses the Prange fallback, including when the residual weight is one or zero. The displayed curves do not increase as support hints accumulate. | cost model with Prange fallback | `sdp/workfactor.ts` `sternWorkBits`/`prangeWorkBits` | `workfactor.test.ts` | Curve card |
| Sampled median work and modeled expected work use the same ledger | calibration | `sdp/*` counters | `adversarial.test.ts` (calibration) | Chart dots + data table |
| Solvers are bounded-weight decoders, fail-closed on bad hints | correctness | `sdp/isd.ts`, `sdp/stern.ts` | `adversarial.test.ts` | — |
| A lower-weight error falls to poly after fewer hints; code length does not enter the bound (mechanism, shown on toys) | error-weight mechanism | `sdp/schemes.ts`, `sdp/workfactor.ts` `hintsToPolynomial` | `workfactor.test.ts` | Compare card |
| Quoted Level-1 weights are different quantities (McEliece injected error t = 64 vs HQC-1 secret-vector ω = 67); HQC secret-vector weight cannot supply the toy rule’s error weight | HQC specification 2026-10-12 Table 8 and this toy model | `sdp/schemes.ts` `realWeight` | `workfactor.test.ts` | Compare footnote, FAQ |
| Recovers `e`, not a decryption forgery | scope | — | — | Attack footnote, caveats, README |

## The work unit (operation ledger)

Both solvers increment a single `OpCounter` (`sdp/gf2.ts`) on comparable
elementary steps:

- **row-combines** during Gaussian elimination (`solveSquare`, and Stern's
  `toSystematic`);
- **candidate tests** — each candidate error whose weight is checked;
- **list entries** — Stern's collision-list construction.

The chart plots `log₂` of this ledger. The modelled curves use the matching
closed forms:

```
prange_bits(n,r,w) = [log₂ C(n,w) − log₂ C(r,w)]  +  log₂(r²)
stern_bits(n,r,w)  = min over (p,ℓ) of  log₂(iters(p,ℓ)) + log₂(r² + |X| + |Y| + collisions),
                     never worse than the Prange fallback
```

## Instance sizing (Gilbert–Varshamov bound)

The main instance is `n=64, k=24, w=11`. The planted error is one solution.
These parameters are near the Gilbert–Varshamov scale, which does not guarantee
that a particular syndrome has a unique low-weight solution. In the idealized
model with independent, uniform binary rows of `H`, a distinct candidate
matches the planted syndrome with probability `2^-40`. Summing over all
weight-at-most-11 candidates other than the planted error gives about 0.84
expected other matches. That expectation describes the random-matrix model,
not the number of matches for the fixed matrix shown in the lab.

The chart’s closed forms assume a single target solution. The toy’s measured
median of work spent and the model’s expected work are different quantities.
The batch counts checked candidates separately. Its median includes work spent
on any seeds that did not produce a verified candidate before stopping. Realized
syndromes can have more than one valid candidate, so a match to syndrome and
weight verifies a candidate and gives no uniqueness guarantee.

## Known limitations

- The perfect-hint oracle is 2021/279's known-error-locations hint, specialised to
  always leak support coordinates; the "≈ w hints" bound is this model's best case.
- The Cayrel et al. syndrome-over-the-integers channel is not implemented, and
  nothing here should be read as a simulation of it.
- MMT/BJMM are not implemented.
- The McEliece-vs-HQC toys illustrate the weight→hints mechanism at two
  deliberately separated weights; they are not scaled models of the real schemes.
  McEliece's `t` weights an injected error. HQC's `ω` weights each sparse
  secret vector, and HQC's decoder handles composite noise. The HQC secret-vector
  weight cannot supply the error weight for the toy rule. Comparing deployed
  schemes requires a separate analysis of their constructions and leakage models.
- Stern's estimator omits lower-order terms; it is calibrated, not derived to full
  precision.
