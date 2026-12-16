# Syndrome Hints

**Hint-ISD · IACR ePrint 2026/341** — a browser demo that runs a *real*
information-set-decoding (ISD) attack on a syndrome-decoding instance over F₂ and
slides its work factor from **exponential (no hints)** toward **polynomial (enough
hints)** as leaked side-channel "hints" accumulate. You add the hints; the curve
collapses; the attack actually runs and verifies its answer.

> Not production crypto — a teaching demo. It attacks small but genuine F₂
> instances; it runs no real Classic McEliece or HQC key recovery.

## What It Is

In this generic **syndrome-decoding problem (SDP)**, the inputs are a public
parity-check matrix `H` and a syndrome `s = H·e`. The goal is to recover a
low-weight error vector `e`. Real code-based schemes define their own key
encodings. Classic McEliece publishes the non-identity part of a systematic
parity-check matrix and keeps the decoding trapdoor private. With no side
information the best known generic attacks (the **ISD** family — Prange, Stern,
MMT, BJMM) cost exponential time.

**Research update (15 November 2026):** [Ghoshal, Ishai, Jain and Sun, ePrint
2026/1630](https://eprint.iacr.org/2026/1630) present a classical
quasipolynomial-time distinguisher that separates a Goppa–McEliece public key
from a uniformly random one, applying to all Classic McEliece parameter sets
considered in the NIST process, and extend it to heuristic ciphertext-decryption
and key-recovery attacks; the authors describe the distinguisher's concrete
estimates as improved but not yet practical, while noting the key-recovery attack
may be relevant to NIST security levels: its preliminary estimates, under the
binary-operations metric, remain close to NIST's baseline security target and
fall strictly below the corresponding targets for the highest-security parameter
sets. That is structural cryptanalysis of the hidden Goppa code, a different
attack path from the generic decoding modelled here: neither the hint slider nor
the work-factor curves address it, and it changes none of them. The curves are
ISD-only models on a toy instance, not an overall security verdict for Classic
McEliece or HQC.

The **Hint-ISD** result (D'Achille, Esser, Kraus, ePrint 2026/341) asks what
happens when information about the error leaks. The main slider reveals exact nonzero
coordinates in a classroom example. Noisy block-weight readings instead supply
uncertain information. The separate information panel models those readings.

### Which hint channel this demo implements

The lesson executes one hint channel, models a second, and cites a third for context:

| Channel | What leaks | Source | Here? |
| --- | --- | --- | --- |
| **Known binary error coordinates** | A known one locates an error. A known zero rules out that position. | Horlemann, Puchinger, Renner, Schamberger, Wachter-Zeh, [*Information-Set Decoding with Hints*](https://doi.org/10.1007/978-3-030-98365-9_4) | **implemented for known ones** (the perfect-hint slider) |
| **Known subblock Hamming weights** | An exact count of ones in a block. A noisy estimate leaves uncertainty about that count. | Same paper studies known exact counts. | **noisy estimate modelled** (the approximate-hint panel) |
| **Syndrome entries over the integers** | a fault suppresses the modular reduction, so the attacker reads integer-valued *syndrome* components — Hint-ISD's "perfect hints" | Cayrel et al., Eurocrypt '21, as described in [ePrint 2026/341](https://eprint.iacr.org/2026/341) | **cited as related work, not simulated** |

The third row is a genuinely different channel from the first: syndrome
components are not error positions, and this demo neither leaks nor models them.

> **Scope note (Adapted).** The slider leaks the *informative* (support)
> coordinates. Exactly w such hints reveal the entire support of a weight-w error.
> Reading w arbitrary coordinates can leave support positions unknown.
> Treat that bound and the McEliece-vs-HQC panel as illustrations of the
> *mechanism*, not reproductions of the paper's quantitative results.

The best-known generic classical attacks form the **ISD family** — of which **Prange**
and **Stern** are implemented here as two selectable real solvers, while **MMT**
and **BJMM** are named as further refinements but are *not* implemented.

This demo makes that concrete:

- **Real crypto.** `src/sdp/` hand-rolls the F₂ linear algebra, builds genuine
  SDP instances (`H`, `s`, planted low-weight `e`), and runs **two real ISD
  solvers** — Prange (`src/sdp/isd.ts`) and Stern (`src/sdp/stern.ts`). If a solver
  finds a candidate, the lab checks **both the syndrome and the weight bound**.
  Stern performs a genuine
  birthday/collision search over the information set, not a Prange loop renamed.
  The perfect-hint path is executed for both, not simulated.
- **Security model.** The attacker sees only `(H, s)` plus whatever hints you
  leak. Nothing is persisted; every instance is generated per session from a seed.
- **What a verified result establishes.** The candidate satisfies the displayed
  syndrome and weight bound. More than one error vector can meet those checks.
  The planted vector is one solution, and matching the syndrome does not
  establish that the candidate is the planted vector. A solver can also stop
  without a verified candidate. The exercise demonstrates syndrome decoding
  on the displayed instance.

## Exhibits

1. **Break it yourself** — a real **algorithm selector (Prange | Stern)** drives
   which genuine solver runs. Leak coordinates of the true error with the
   perfect-hint slider (the error vector is shown from the **attacker's view** —
   `?` for unknown, `🔓` for leaked — with an optional "show planted truth"), then
   press **Run**, **Run both**, or **Reset**. Each run is 15 seeded attacks; a
   **comparative results table** records the median work with a p10–p90 spread,
   the median permutations, and the number of seeds that returned a candidate checked for both syndrome and weight. The median includes work spent on any seeds that stopped without a verified candidate.
2. **Watch it collapse** — the headline chart: **two real work-factor curves**
   (Prange and Stern) versus hint count. The vertical gap compares the
   work estimates at the same number of hints; sliding right is the hint axis. At full support the curves meet the model’s elimination reference, while the
   demo checks the known candidate with zero search iterations. The chart shows the **measured medians** of your runs overlaid
   as dots when support remains unknown, with the same values in an accessible
   data table. Rerunning a setting reuses the same 15 seeds.
3. **Inspect the instance** — the real `H` (`40×64`) and syndrome `s` you just
   attacked; an optional hand-decode exercise lets you flip a candidate `e` and
   watch `H·e` get compared, bit for bit, against `s`. A valid candidate must
   match `s` and meet the weight bound. Loading the planted example fills the
   toggles with one valid solution. Each toggle keeps its position name, with pressed for 1 and unpressed for 0. Hiding the highlights keeps the current
   candidate.
4. **Approximate hints (model)** — the soft-decision recasting of a noisy
   Hamming-weight leak. The slider gives an information upper bound using
   the assumed conditional entropy averaged over possible readings. Seven equally
   likely weights maximize prior entropy at log₂(7). Six independent fair bits
   give a nonuniform weight distribution with 2.333 bits of prior entropy.
   The calculation bounds mutual information about the weight and does not
   measure decoding work.
5. **McEliece vs HQC** — the error-weight *mechanism* on two toys: a lower-weight
   error reaches polynomial time after fewer informative support hints, and the
   code length does not enter this bound. Illustrative, not a scaled model of
   the real schemes. McEliece's quoted Level-1 injected error has weight `t=64`;
   the [HQC team's 12 October 2026 specification, Table 8](https://pqc-hqc.org/doc/hqc_specifications_2026_10_12.pdf)
   sets each HQC-1 sparse *secret vector* to `ω=67`, up from 66. HQC's decoder
   handles the composite noise `x·r₂ − r₁·y + e`. The secret-vector weight
   cannot supply the error weight for this toy rule or rank the schemes.
6. **Reference** — the exact Prange and Stern work-factor formulas, the explicit
   hint-count-to-polynomial bound (`≈ w`), and the sources. See also
   [METHODOLOGY.md](METHODOLOGY.md) for the full claim → source → code → test → UI
   trace.

## When to Use It

- **Use it** to teach why code-based security depends on the *secrecy of the whole
  error*, and how fault/side-channel leakage — not a break of the math — degrades
  it; and to build intuition for why the error weight, not the code length, is
  what an error-location leak has to burn through.
- **Do NOT use it** as an attack tool or a security estimate for real parameters.
  The runnable instances are tiny by design; the real Level-1 numbers are quoted
  as facts, not reproduced.

## Live Demo

<https://systemslibrarian.github.io/crypto-lab-syndrome-hints/>

Drag the hint slider, run the real attack, and compare the measured red dot to the
modelled orange curve. The dark interface is covered by the AA accessibility
gate at both desktop and phone widths.

## What Can Go Wrong

- **Reading it as a break or a security proof.** This toy demonstrates
  *leakage-assisted* decoding, not a break or a security proof of Classic McEliece
  or HQC. With no hints, it returns to baseline decoding search. Preventing the
  modeled leakage addresses this channel; other attacks and implementation
  assumptions require separate analysis.
- **Over-trusting a single run.** One ISD run is a random draw around the expected
  work. Each measured dot is the median of 15 runs. The model curve gives an
  expected value, which can differ from the sample median.
- **Confusing model with measurement.** The decoding trials use exact error
  locations. The work-factor curve estimates decoding work. The noisy-weight
  panel bounds mutual information about the weight and does not estimate decoding work.
- **Assuming faults always help maximally.** The slider leaks *informative*
  (support) coordinates; faults that hit zeros help less. The `≈ w` bound is the
  best case.

## Real-World Usage

The lineage is live cryptographic-engineering concern: fault attacks (Cayrel et
al., leaking syndrome entries over the integers) and template/power-analysis
attacks against code-based KEM implementations motivate constant-time decoders,
fault detection, and masking. The decoding trials use known error locations.
The separate noisy-weight panel models uncertainty about a block weight. Hint-ISD quantifies
how much a given amount of leakage is worth to an attacker — directly relevant to
code-based systems. ISO/IEC standardized Classic McEliece in June 2026. NIST
selected HQC for standardization in March 2025. [ISO/IEC amendment](https://www.iso.org/standard/86890.html) · [NIST selection](https://csrc.nist.gov/news/2025/hqc-announced-as-a-4th-round-selection).

## How to Run Locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest unit tests + spec KATs
npm run build      # tsc --noEmit && vite build
npm run test:a11y  # browser claims + axe-core WCAG gate, dark theme at two widths
```

## Related Demos

- [crypto-lab-syndrome-drain](https://systemslibrarian.github.io/crypto-lab-syndrome-drain/) — multi-instance (DOOM) degradation of code-based KEMs
- [crypto-lab-mceliece-gate](https://systemslibrarian.github.io/crypto-lab-mceliece-gate/) — Classic McEliece up close
- [crypto-lab-hqc-vault](https://systemslibrarian.github.io/crypto-lab-hqc-vault/) — HQC's quasi-cyclic structure
- [crypto-lab-lwe-hints](https://systemslibrarian.github.io/crypto-lab-lwe-hints/) — the lattice analogue: LWE with hints

## Build & Verify

- **Unit tests:** 62 Vitest tests across `src/sdp/*.test.ts`, run in CI before every
  deploy. This includes **16 spec known-answer tests** for the [7,4] Hamming code:
  9 syndrome KATs (`src/sdp/instance.test.ts`) — every single-bit error has syndrome
  equal to its position's binary value, plus zero-syndrome and XOR-linearity — and
  **7 Stern decoding KATs** (`src/sdp/stern.test.ts`), where Stern recovers each
  canonical single-bit error of the Hamming code.
- **Correctness embodied:** the Prange and Stern tests confirm each real attack
  recovers `e` with `H·e = s` verified, that full support leakage collapses the
  search to 0 iterations (polynomial), and that Stern's measured work is genuinely
  **lower than Prange's** on the same instance.
- **Cross-checked against ground truth:** `src/sdp/adversarial.test.ts` compares both
  solvers to **exhaustive minimum-weight decoding** on tiny instances, round-trips the
  hint reduction/reconstruction, checks fail-closed behaviour on contradictory hints,
  and **calibrates** the measured medians against the work model over a grid of
  Gilbert–Varshamov-bound instances (Prange within ~2 bits; Stern's model a mild
  conservative over-estimate).
- **Work-factor model:** `src/sdp/workfactor.test.ts` checks both curves are
  monotone in hints, hit the polynomial floor, and that Stern's model stays below
  Prange until both converge.
- **Behaviour gate:** `e2e/behavior.spec.ts` asserts the scientific contract in a
  real browser — the selected algorithm actually runs, results verify `H·e = s`, the
  two sliders stay in sync, Run both/Reset work, and there is no horizontal overflow
  at a 375 px phone width.
- **Implemented algorithms:** Prange and Stern only. MMT and BJMM are named as
  further ISD refinements but are not implemented.
- **Accessibility gate:** `@axe-core/playwright` scans the production build for zero
  WCAG 2.1 A/AA violations in the supported **dark** theme at desktop and phone
  widths; it drives every panel into its post-interaction state (both solvers,
  the run table, the attacker/planted views,
  all details) first. The GitHub Pages deploy is blocked on any violation.

## Performance

The instance is an honestly-labelled toy at the **Gilbert–Varshamov bound**
(`n = 64`, `k = 24`, `w = 11`). The planted error is one solution. The syndrome and weight checks verify
a candidate. Other low-weight solutions can exist. The work model assumes one
solution. Both real solvers finish in a few
milliseconds on a desktop browser. All computation is in the browser — no
backend, no network calls.

---

*Part of the [Crypto Lab](https://crypto-lab.systemslibrarian.dev/) suite.*

*"So whether you eat or drink or whatever you do, do it all for the glory of God." — 1 Corinthians 10:31*
