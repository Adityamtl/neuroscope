# NeuroScope — From Spike to Memory

[![CI](https://github.com/Adityamtl/neuroscope/actions/workflows/ci.yml/badge.svg)](https://github.com/Adityamtl/neuroscope/actions/workflows/ci.yml)
[![Live demo](https://img.shields.io/badge/live_demo-adityamtl.github.io%2Fneuroscope%2F-0e7a67)](https://adityamtl.github.io/neuroscope/)

**▶ Live: https://adityamtl.github.io/neuroscope/**

An interactive computational-neuroscience laboratory built for **NeuroQuest 2026** (Global Innovation League).
One connected story across classic models at every scale, running entirely in the browser — no backend, no
accounts, no tracking, no personal data. A guided mission arc (Fire → Strengthen → Remember → Protect →
Time it → Reflect) carries learners from a single spiking axon to an original forgetting/replay experiment.

![NeuroScope hero](docs/screenshots/00-hero.png)

## The five labs

| # | Lab | Scale | Core question | You try |
|---|---|---|---|---|
| 1 | **Spike Lab** | One axon patch | How does a spike start? | Hodgkin–Huxley (1952): vary current amplitude/duration, watch Na⁺ (m, h) and K⁺ (n) gates at the peak, derive the strength–duration curve. |
| 2 | **Synapse Lab** | One junction | How do synapses learn from activity rates? | HFS (100 Hz) → LTP-like strengthening; LFS (1 Hz) → LTD-like weakening; induction (weight) separated from expression (test response × receptor availability). |
| 3 | **Memory Net Lab** | 64-neuron network | How does a network remember? | Hopfield (1982): store patterns (presets or draw your own), corrupt with noise, watch energy descent — and spurious attractors past capacity. |
| 4 | **Forgetting & Replay** (capstone) | Sequential learning | Why do new memories erase old ones? | Bounded-weight network learns patterns one after another. Sweep replay effort across paired seeds: no replay leaves old memories at ≈69% (newest ≈100%); sweet spot R=3 keeps both ≈95%+; heavy replay rescues old (≈99%) but sacrifices the newest (≈79%). |
| 5 | **Timing Lab** | Two neurons, ±20 ms | What if learning depends on order? | STDP (Bi & Poo, 1998): identical spike counts potentiate (causal ×60 → 1.31×) or depress (anti-causal → 0.70×) purely by millisecond order; alternating/jittered schedules cancel. |

### Lab 4 extensions (measured, reported honestly)

- **Blocked vs interleaved replay.** Both schedules spend the *identical* number of synaptic updates (verified
  programmatically); only delivery order differs — blocked (new pattern first, then replay) vs interleaved
  (replay spread between new-pattern passes). At default parameters interleaving changes old-memory retention by
  **at most 0.8 pts** and leaves the sweet spot at R=3 in both schedules — a near-null result: at this scale,
  *total replay amount* matters, its ordering within an episode barely does. The lab reports whatever the
  current parameters produce, not a canned conclusion.
- **Weight-bound robustness.** The trade-off shape (forgetting at R=0, replay rescue, interior sweet spot)
  persists across saturation bounds ±0.08 / ±0.12 / ±0.20; only magnitudes move (R=0 old retention: 57% / 69% /
  84%). Pinned by automated checks.
- A **research brief** (question, method, results tables, interpretation, limitations) regenerates from the
  learner's current parameters, and every sweep exports as CSV.

![Replay capstone](docs/screenshots/03-replay-lab4.png)

## Honest scope (also stated in the app)

- Lab 1 is the published biophysical model (classic 6.3 °C squid-axon parameters).
- Labs 2, 3 and 5 are established *simplified* models; Lab 4 demonstrates a qualitative mechanism
  (bounded-weight interference/replay), not a quantitative consolidation model. Assumptions and failure modes
  are documented in the app's "Model notes & limitations" section. Nothing is diagnostic or clinical; no
  patient data is used.

## For classrooms

- **Educator guide** (`docs/EDUCATOR_GUIDE.md`) — learning objectives per lab, a 60-minute lesson plan,
  discussion prompts (including how to teach the interleaving near-null result), and assessment mapping.
- **Student worksheet** (`docs/STUDENT_WORKSHEET.md`) — printable predict–observe–explain tasks for each lab.
- Mission progress resets in one click (shared Chromebooks), the concept check is keyboard-operable, and the
  lab report exports as markdown.

## Run locally

```bash
npm install
npm run dev      # dev server
npm run build    # production build to dist/
npm run preview -- --host 127.0.0.1 --port 4173
```

## Verify the models

```bash
npm run verify   # 31 automated checks on the pure model modules (Node, via esbuild)
npm run test:e2e # headless-Chrome click-through of all 6 missions (needs preview running, or set BASE_URL)
BASE_URL=https://adityamtl.github.io/neuroscope/ npm run test:e2e   # same E2E against the live site
```

Checks include: HH subthreshold/threshold/repetitive firing at the exact preset values and the
strength–duration curve; HFS strengthens / LFS weakens / receptors scale expression only; Hopfield recall ≥90%
from 25% noise for all preset patterns with monotonically non-increasing energy; the Lab 4 replay trade-off,
blocked-vs-interleaved update-budget parity and its measured near-null effect, and weight-bound robustness; and
the Lab 5 STDP window/schedules. CI runs `verify` + `build` on every push.

## Deploy

GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`) — every push to `main` redeploys
https://adityamtl.github.io/neuroscope/. `vite.config.ts` uses `base: './'`, so the same build also works at a
domain root (Vercel/Netlify defaults need no config). **Keep the repo public**: GitHub Pages on free accounts
requires a public repository.

## Tech / structure

- React + TypeScript + Vite, custom CSS design system (no UI framework), Canvas plots (`src/components/Plot.tsx`)
- Pure model modules: `src/models/hodgkinHuxley.ts`, `plasticity.ts`, `hopfield.ts`, `replay.ts`, `stdp.ts`
- Labs: `src/components/SpikeLab.tsx`, `SynapseLab.tsx`, `MemoryLab.tsx`, `ReplayLab.tsx`, `TimingLab.tsx`; shell/quiz/report: `src/App.tsx`
- Tests: `scripts/verify-models.ts` (model checks), `scripts/e2e-missions.mjs` (browser click-through)

## References

See the References section inside the app (Hodgkin & Huxley 1952; Hebb 1949; Bliss & Lømo 1973;
Malenka & Bear 2004; Lüscher & Malenka 2012; Artola et al. 1990; Shouval et al. 2002; Hopfield 1982;
McClelland et al. 1995; French 1999; Rasch & Born 2013; Markram et al. 1997; Bi & Poo 1998;
Song, Miller & Poo 2000; Pfister & Gerstner 2006; Kandel et al., *Principles of Neural Science*).
Verify citations against your library before submitting.
