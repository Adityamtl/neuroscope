# NeuroScope — submission kit

Everything needed to fill the NeuroQuest 2026 (Devpost) submission form.

## Links

- **Live project:** https://adityamtl.github.io/neuroscope/
- **Source code:** https://github.com/Adityamtl/neuroscope
- **Full copy-paste description:** see “Full project description” at the end of this file.

## Titles

- Recommended: **NeuroScope — From Spike to Memory**
- Short tagline: *Fire a neuron. Strengthen its synapse. Recover a memory from noise — then find out whether replay can save old memories from forgetting.*

## Elevator pitch (30 seconds)

One interactive lab links the three classic levels of neuroscience: a Hodgkin–Huxley neuron spikes (Lab 1), its synapse strengthens or weakens by calcium rules (Lab 2), and a Hopfield network stores and recovers memories (Lab 3). The capstone (Lab 4) turns the apparatus into an experiment: in a bounded-weight network that learns sequentially, we sweep replay effort across paired seeds and measure the stability–plasticity trade-off — no replay leaves old memories at ~69% while the newest is ~100%; moderate replay retains both at ~95%+; heavy replay rescues the old (~99%) by sacrificing the new (~79%). Lab 5 (STDP timing) completes the arc: identical pre/post spike counts potentiate (causal ×60 → 1.31×) or depress (anti-causal → 0.70×) purely by millisecond order. Learners reproduce the result live, export the data, and download an auto-generated research brief.

## Demo video storyboard (2–3 minutes)

| Time | Screen | Say / do |
|---|---|---|
| 0:00 | Hero | “How does a spike become a memory — and why do new memories erase old ones?” |
| 0:15 | Lab 1 Spike | Click **Subthreshold** (no spike), then **Strong pulse** (one spike). Point at the undershoot/refractory dip. |
| 0:45 | Lab 1 experiment | Show the strength–duration curve: short pulses need more current; rheobase ≈2.3 µA/cm². |
| 1:00 | Lab 2 Synapse | Click **HFS** (weight climbs), then **LFS** (weight falls). Note receptors ≠ learning. |
| 1:25 | Lab 3 Memory | Corrupted cue recovers the letter; mention spurious attractors past capacity. |
| 1:45 | **Lab 4 Replay (headline)** | Read the crossing curves: teal old-memory retention climbs with replay, ochre newest-memory retention falls. Drag “Replay effort to test” to the sweet spot (3 epochs, ~95%/98%) and complete Mission 4. Toggle **Interleaved replay** — same update budget, only order differs — and report the honest result: retention barely moves (≤0.8 pts at defaults); amount matters, order doesn’t. |
| 2:20 | Lab 5 Timing | Click **Causal +10 ms**, then **Anti-causal −10 ms** — same spikes, opposite learning. Point at the window crossing zero. |
| 2:35 | Research brief | Click **Download research brief** — “the lab writes its own methods and results section.” |
| 2:50 | Close | “One apparatus, five scales, two emergent lessons — the replay trade-off and timing causality — and every claim is a live, exportable simulation.” |

## Screenshots (in `docs/screenshots/`)

- `00-hero.png` — landing hero
- `01-spike-lab.png` — Spike Lab with live trace
- `02-synapse-lab.png` — Synapse Lab (HFS default, 2.98× weight)
- `03-replay-lab4.png` — capstone trade-off chart (headline image)
- `05-timing-lab.png` — Timing Lab STDP window
- `04-mobile.png` — mobile responsive check

## Judging-criteria map

- **Scientific accuracy (30%)** — published HH model; documented equations, assumptions and limitations in Model Notes; 31 automated model checks (`npm run verify`), CI on every push, and a committed browser E2E (`npm run test:e2e`).
- **Innovation & creativity (25%)** — cross-scale mission arc (spike → synapse → network → forgetting/replay) plus an original capstone experiment with an emergent trade-off result.
- **Potential impact (20%)** — free, no-login, runs on any browser/Chromebook; for high-school and intro-undergraduate neuroscience teaching; CSV export for coursework.
- **Research & execution (15%)** — paired-seed sweeps, mean ± SEM bands, capacity experiment, matched-budget blocked-vs-interleaved schedule comparison (honest near-null at defaults), weight-bound robustness panel, auto-generated brief; zero-backend, works offline after load; CI + model checks + browser E2E in repo.
- **Presentation & documentation (10%)** — guided missions, concept check, educator guide + student worksheet, this document, public repo with incremental commit history.

## References to paste

Hodgkin & Huxley (1952); Hebb (1949); Bliss & Lømo (1973); Malenka & Bear (2004); Lüscher & Malenka (2012); Artola, Brocher & Singer (1990); Shouval, Bear & Cooper (2002); Hopfield (1982); McClelland, McNaughton & O’Reilly (1995); French (1999); Rasch & Born (2013); Kandel et al., *Principles of Neural Science*. Full citations are in the app’s References section — verify against your library before submitting.

## Pre-submit checklist

- [x] Deployed (GitHub Pages, auto-deploys on push to `main`)
- [x] Live link verified in a fresh request (page + JS + CSS return 200)
- [x] End-to-end mission/quiz click-through verified (6/6 missions)
- [ ] Record demo video from the storyboard above
- [ ] Paste title, description, references and screenshots into Devpost
- [ ] Paste live link + repo link as Project Link / code link
- [ ] Submit at least 1 hour before the deadline and re-open the live link once more
- [ ] Optional afterwards: ArgosX scan for Most Secure Build (start ≥1 day early; scans after submit don’t affect judging)

## Full project description (paste into Devpost)

```text
NeuroScope — From Spike to Memory

PROBLEM
Neuroscience students meet the action potential, synaptic plasticity, and associative memory as three disconnected textbook chapters. The mechanisms linking them — ionic currents, calcium-dependent strengthening, and attractor dynamics — are usually only seen as static diagrams. NeuroScope unifies them into one interactive computational-neuroscience laboratory.

WHAT IT IS
An entirely client-side web app (React + TypeScript, no backend, no accounts, no personal data) with three core simulation labs, two capstone experiments (Forgetting & Replay; STDP Timing), and a guided mission arc:

1) SPIKE LAB — a Hodgkin–Huxley (1952) conductance model of the squid axon patch. Users vary injected-current amplitude and duration, test subthreshold vs suprathreshold responses, and inspect Na+ (m, h) and K+ (n) gate trajectories at the voltage peak.

2) SYNAPSE LAB — a calcium-threshold teaching model of bidirectional plasticity. Stimulation frequency and pulse count shape a Ca2+ proxy; high accumulated Ca2+ yields LTP-like strengthening, moderate Ca2+ yields LTD-like weakening. Induction (weight) is deliberately separated from expression (test-pulse response scaled by receptor availability).

3) MEMORY NET LAB — a Hopfield (1982) associative-memory network. Users store pixel patterns (including a drawable custom pattern), corrupt one with noise, and watch asynchronous updates descend an energy landscape to recover — or fail to recover — the original, including spurious attractors beyond capacity.

4) FORGETTING & REPLAY (capstone experiment) — asks whether replaying older memories can protect them from being overwritten by newer learning in a bounded-weight network. Sweeping replay effort across seeds reveals a stability–plasticity trade-off with an interior sweet spot: no replay leaves old memories at ~69% while the newest is ~100%; moderate replay retains both at ~95%+; heavy replay pushes old retention to ~99% but drops the newest to ~79%. Results plot with mean ± SEM bands, auto-generate a research brief (question, method, results table, interpretation, limitations), and export CSV.

5) TIMING LAB (STDP) — spike-timing-dependent plasticity. The same pre/post spike counts strengthen or weaken a synapse purely by millisecond order: causal pre→post pairings (Δt>0) potentiate through an exponential window (τ≈20 ms, Bi & Poo 1998), anti-causal pairings depress, and alternating/jittered schedules cancel — demonstrating that timing itself carries learning information beyond firing rate (Lab 2).

All five labs feed one narrative mission sequence (Fire → Strengthen → Remember → Protect → Time it → Reflect) with an in-app concept check, model notes stating equations, assumptions and limitations, and an exportable lab report. Each lab also includes a computed experiment panel (strength–duration curve, protocol comparison table, Hopfield capacity sweep) and CSV export of raw traces for analysis in notebooks or spreadsheets.

SCIENTIFIC HONESTY
Lab 1 is the published biophysical model. Labs 2–3 are established simplified models; the app labels their assumptions and failure modes in the UI rather than overstating fidelity. Nothing here is diagnostic or clinical, and no patient data is used.

IMPACT & AUDIENCE
Built for high-school and introductory undergraduate neuroscience teaching: free, runs on any browser or school Chromebook, keyboard-operable controls, and readable trace summaries for learners who cannot perceive colour/plots alone.

LIMITATIONS & NEXT STEPS
Single-compartment, point-neuron simplifications throughout; plasticity is a phenomenological calcium rule, not a reaction-kinetics simulation. Next steps: classroom trials with think-aloud protocols, spaced-repetition prompts, and optional scripting (CSVs) of the Hodgkin–Huxley parameters.
```
