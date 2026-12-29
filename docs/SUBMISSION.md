# NeuroScope — submission kit

Everything needed to fill the NeuroQuest 2026 (Devpost) submission form.

## Links

- **Live project:** https://adityamtl.github.io/neuroscope/
- **Source code:** https://github.com/Adityamtl/neuroscope
- **Full copy-paste description:** the live app → *Submission kit* section → “Project description (copy-paste ready)”, or the **Copy description to clipboard** button. (Single source of truth lives in `src/App.tsx` so it never drifts from this doc.)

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
| 1:45 | **Lab 4 Replay (headline)** | Read the crossing curves: cyan old-memory retention climbs with replay, amber newest-memory retention falls. Drag “Replay effort to test” to the sweet spot (3 epochs, ~95%/98%) and complete Mission 4. |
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

- **Scientific accuracy (30%)** — published HH model; documented equations, assumptions and limitations in Model Notes; 22 automated model checks (`npm run verify`).
- **Innovation & creativity (25%)** — cross-scale mission arc (spike → synapse → network → forgetting/replay) plus an original capstone experiment with an emergent trade-off result.
- **Potential impact (20%)** — free, no-login, runs on any browser/Chromebook; for high-school and intro-undergraduate neuroscience teaching; CSV export for coursework.
- **Research & execution (15%)** — paired-seed sweeps, mean ± SEM bands, capacity experiment, auto-generated brief; zero-backend, works offline after load.
- **Presentation & documentation (10%)** — guided missions, concept check, submission kit in-app, this document, public repo with incremental commit history.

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
