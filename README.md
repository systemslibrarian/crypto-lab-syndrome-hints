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
- **A Challenge for students.** After the exhibits, students write the attack
  themselves in Python: their program asks for leaked error positions one at a
  time, runs its own information-set decoding, and must find an error vector with
  `H·e = s` and weight at most `w` using at most 18 hints. See
  [Challenge](#challenge-decode-with-as-few-hints-as-you-can).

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
7. **Challenge** — write the decoder yourself in Python, ask for as few perfect
   hints as you can, and measure how often your program wins fresh games. It
   stands after the exhibits, before Further reading.

## Challenge: decode with as few hints as you can

The **Challenge** panel (link: `#challenge`; the older names `#student-adversary`
and `#attack-challenge` open it too) runs a student's own Python program in the
page, in a worker, against fresh games. Level **Advanced**, kind **Recover**.

- **Every game** makes a new instance of the kind that the lab's `makeInstance`
  (`src/sdp/instance.ts`) makes: a random parity-check matrix `H` with `r = 100`
  rows and `n = 200` columns, a planted error `e` with exactly `w = 22` ones, and
  `s = H·e` from the lab's own `matVec`. The bits come from the browser's
  cryptographic random generator, not from `makeInstance`'s 32-bit seed: every
  entry of `H` shows one bit of that seed's mulberry32 stream, so a program could
  search the 2^32 seeds in JavaScript (Pyodide can run it) for the one that
  reproduces `H` and rebuild `e` without a hint. The size is larger than the page's example (n = 64) so that a search
  without hints almost never finishes within the 4-second limit per game: plain
  guessing needs about 15 million guesses, and a collision search in the style
  of Stern (two error positions in each half, 10 collision bits) still needs
  about 20,000 rounds, which took several minutes in a CPython test.
- **The program receives** `oracle.info()` (free, at most 4 calls): `n`, `k`, `r`,
  `w`, `max_hints`, `H` as 100 texts of 200 characters `0`/`1`, and `s` as one
  text. `oracle.hint()` (at most 18 per game) returns one position where `e` has
  a 1, in a fresh random order, never the same position twice.
- **It returns** `def recover(oracle) -> str`: one text of exactly 200 characters
  `0`/`1`, character `j` being position `j`.
- **A game is won** when `H·e = s` and the weight is at most 22, judged with the
  lab's own `matVec` and `weight` (`src/sdp/gf2.ts`). Any vector that passes both
  checks counts, also one that is not the planted vector; on these sizes another
  one exists in about 1 game in 10. The result title says how many hints were
  used. A 19th hint, a fifth `info()` call, an argument, or a malformed answer
  ends the run as an error, never as a win. `oracle.hint()`, `oracle.hint(None)`
  and `oracle.hint([])` all count as a call with no argument, on the page and in
  the kit alike.
- **The idea.** After `h` hints, one information-set guess holds every unknown
  error position with chance `C(r, w − h) / C(n − h, w − h)`: about 1 in 15
  million with no hints, 1 in 21.5 with 17 hints and 1 in 11.3 with 18.
- **Predicted results** (10 games): the worked solution asks for hints until
  the chance that all 150 of its guesses fail is below 1 in 100,000, which here
  takes 18 hints, and wins **10 of 10**; the starter returns the all-zero vector and wins
  **0**; the control — the same solution without the hints and with the same
  150 guesses — wins **0** (about 1 game in 100,000).
  Any decoder counts: with all 18 hints, a meet-in-the-middle search over pairs
  of the remaining columns also finds the last 4 positions at once, but with
  fewer hints it grows far faster than information-set decoding. The worked
  explanation says so.
- **The Python kit** (`python/`, downloadable from the page as
  `syndrome-hints-python-kit.zip`) plays the same game with the standard library
  only: `python3 run_game.py starters/decode_with_hints.py`. It has the starter,
  the worked solution, an independent `oracle.py`, a fixture computed with numpy
  and exact binomials, and its own tests. Run only your own or trusted Python files.
  The native kit runs them with your local account’s permissions.
- The game lives in `src/challenge/syndrome-decoding.ts`, its tests in
  `src/challenge/syndrome-decoding.test.ts`, the panel in
  `src/student-challenge.ts`, and the browser tests in `e2e/challenge.spec.ts`.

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
npm test           # Python kit tests, then Vitest unit tests + spec KATs
npm run build      # reading check, tsc --noEmit, maintenance controls, vite build
npm run test:a11y  # browser claims, the Challenge + axe-core WCAG gate, dark theme at two widths
npm run test:challenge-mutations  # every deliberate mistake in the Challenge game must be caught
```

The Python kit runs on its own too: `cd python && python3 run_game.py starters/decode_with_hints.py`.

## Build & Verify

- **Unit tests:** 72 Vitest tests, run in CI before every deploy: 63 across
  `src/sdp/*.test.ts` and `src/ui/format.test.ts`, and 9 for the Challenge game in
  `src/challenge/syndrome-decoding.test.ts`. This includes **16 spec known-answer tests** for the [7,4] Hamming code:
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
  all details, and the Challenge after a finished batch and after an error) first.
  The GitHub Pages deploy is blocked on any violation.
- **Challenge:** `npm test` also runs the 11 tests of the Python kit
  (`python/tests/test_kit.py`), which reproduce the numpy fixture and check every
  rule of the kit's own game. `e2e/challenge.spec.ts` (14 browser tests, part of
  `npm run test:a11y`) runs the starter, the worked solution and the control in
  the page, and every misuse. `npm run test:challenge-mutations` applies 45
  deliberate mistakes to `src/challenge/syndrome-decoding.ts`, one at a time, and
  requires the named test to fail for each; the result is kept in
  `mutation-evidence-challenge.json`.

## Performance

The instance is an honestly-labelled toy at the **Gilbert–Varshamov bound**
(`n = 64`, `k = 24`, `w = 11`). The planted error is one solution. The syndrome and weight checks verify
a candidate. Other low-weight solutions can exist. The work model assumes one
solution. Both real solvers finish in a few
milliseconds on a desktop browser. All computation is in the browser — no
backend, no network calls.

## Further reading

<!-- BEGIN GENERATED FURTHER READING -->

The research papers and specifications behind this lab: where each construction comes from, the attacks and analyses that test it, and the standards it follows. Each note says what that source adds to this lab.

- **Information-set decoding with hints.** A.-L. Horlemann, S. Puchinger, J. Renner, T. Schamberger, A. Wachter-Zeh. Information-Set Decoding with Hints. Code-Based Cryptography (CBCrypto 2021), Lecture Notes in Computer Science, pp. 60–83, Springer, 2022. [doi:10.1007/978-3-030-98365-9_4](https://doi.org/10.1007/978-3-030-98365-9_4). The lab’s source for hints that reveal error positions, the hint model of the slider and of the Challenge.
- **Information-set decoding against McEliece.** P. J. Lee, E. F. Brickell. An Observation on the Security of McEliece’s Public-Key Cryptosystem. Advances in Cryptology — EUROCRYPT ’88, Lecture Notes in Computer Science, pp. 275–280, Springer, 1988. [doi:10.1007/3-540-45961-8_25](https://doi.org/10.1007/3-540-45961-8_25). Its abstract describes picking positions at random in the hope that none is in error, and a generalised version that lowers the work: the guess that Prange’s solver and the Challenge repeat.
- **Improving Stern’s attack on McEliece.** D. J. Bernstein, T. Lange, C. Peters. Attacking and Defending the McEliece Cryptosystem. Post-Quantum Cryptography (PQCrypto 2008), Lecture Notes in Computer Science, pp. 31–46, Springer, 2008. [doi:10.1007/978-3-540-88403-3_3](https://doi.org/10.1007/978-3-540-88403-3_3). Presents several improvements to Stern’s attack, the collision search of the lab’s second solver, and shows that McEliece with its originally proposed parameters can be broken that way; it then proposes new parameters.
- **A later refinement: BJMM.** A. Becker, A. Joux, A. May, A. Meurer. Decoding Random Binary Linear Codes in 2^(n/20): How 1 + 1 = 0 Improves Information Set Decoding. Advances in Cryptology — EUROCRYPT 2012, Lecture Notes in Computer Science, pp. 520–536, Springer, 2012. [doi:10.1007/978-3-642-29011-4_31](https://doi.org/10.1007/978-3-642-29011-4_31). The BJMM refinement of information-set decoding, which the page names but does not implement.
- **Template attack that leaks block weights.** S. Bitzer, J. Delvaux, E. Kirshanova, S. Maaßen, A. May, A. Wachter-Zeh. How to Lose Some Weight: A Practical Template Syndrome Decoding Attack. Designs, Codes and Cryptography 93(7), pp. 2503–2519, 2025. [doi:10.1007/s10623-025-01603-1](https://doi.org/10.1007/s10623-025-01603-1). A template attack, run with ChipWhisperer equipment on Classic McEliece on an ARM Cortex-M4, reads the Hamming weights of 32-bit blocks of the secret error vector and uses them to speed up information-set decoding: the block-weight leak that the approximate-hints panel models.
- **Laser fault attack on the syndrome.** P.-L. Cayrel, B. Colombier, V.-F. Drăgoi, A. Menu, L. Bossuet. Message-Recovery Laser Fault Injection Attack on the Classic McEliece Cryptosystem. Advances in Cryptology — EUROCRYPT 2021, Lecture Notes in Computer Science, pp. 438–467, Springer, 2021. [doi:10.1007/978-3-030-77886-6_15](https://doi.org/10.1007/978-3-030-77886-6_15). Recovers the message of a Classic McEliece ciphertext with laser fault injection that leaves a faulty syndrome: the fault channel that the lab cites as related work but does not simulate.

<!-- END GENERATED FURTHER READING -->

The page and this list share `src/reading.json`. Run `npm run reading:write` after editing it; the build runs `npm run reading:check`. [The verification record](docs/doi-verification.json) records the bibliographic checks. The sources cited elsewhere in this README and on the page are unchanged.

## Related demos

<!-- BEGIN GENERATED RELATED DEMOS -->

- [Syndrome Drain](https://systemslibrarian.github.io/crypto-lab-syndrome-drain/)
- [McEliece Gate](https://systemslibrarian.github.io/crypto-lab-mceliece-gate/)
- [HQC Vault](https://systemslibrarian.github.io/crypto-lab-hqc-vault/)
- [LWE Hints](https://systemslibrarian.github.io/crypto-lab-lwe-hints/)
- [HQC Timing](https://systemslibrarian.github.io/crypto-lab-hqc-timing/)

<!-- END GENERATED RELATED DEMOS -->

---

*Part of the [Crypto Lab](https://crypto-lab.systemslibrarian.dev/) suite.*

*"So whether you eat or drink or whatever you do, do it all for the glory of God." — 1 Corinthians 10:31*
