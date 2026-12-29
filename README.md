# NeuroScope — From Spike to Memory

An interactive computational-neuroscience laboratory built for **NeuroQuest 2026** (Global Innovation League).
One connected story across classic models at every scale, all running client-side in the browser — no backend, no accounts,
no tracking, no personal data.

## The labs

1. **Spike Lab** — Hodgkin–Huxley (1952) conductance model. Vary injected-current amplitude/duration; inspect
   Na⁺ (m, h) and K⁺ (n) gates at the voltage peak; discover the strength–duration curve and refractory period.
2. **Synapse Lab** — calcium-threshold plasticity teaching model. HFS (100 Hz) → LTP-like strengthening,
   LFS (1 Hz) → LTD-like weakening. Induction (synaptic weight) is separated from expression (test-pulse
   response × receptor availability), with a synapse diagram, weight and Ca²⁺ traces, and a threshold meter.
3. **Memory Net Lab** — Hopfield (1982) associative memory. Store pixel patterns (presets or draw your own),
   corrupt one with noise, and watch asynchronous updates descend the energy landscape — including spurious
   attractors past capacity. Weight-matrix heatmap and per-sweep energy plot included.
4. **Forgetting & Replay (capstone experiment)** — asks whether replaying older memories protects them from
   being overwritten by newer learning in a bounded-weight network. Sweeping replay effort across paired seeds
   traces a stability–plasticity trade-off (no replay: old ≈69%, new ≈100%; sweet spot R=3: both ≈95%+;
   heavy replay: old ≈99%, new ≈79%), with mean ± SEM bands, a results table, CSV export, and an
   auto-generated research brief (question, method, results, interpretation, limitations).
5. **Timing Lab (STDP)** — spike-timing-dependent plasticity. Identical pre/post spike counts potentiate or
   depress purely by millisecond order (causal pre→post ×60 at +10 ms → 1.31×; anti-causal → 0.70×;
   alternating/jittered → ≈1.0×), with the exponential Bi & Poo window plotted live and a protocol-schedule
   comparison table. Timing itself is the learning signal Lab 2's rate model cannot express.

Each lab also carries a small computed **experiment panel** — a live strength–duration curve (Lab 1), an
all-presets comparison table (Lab 2), a capacity sweep of recall vs stored-patterns × noise (Lab 3), and a
protocol-schedule comparison (Lab 5) — plus **CSV export** of raw traces for notebooks/spreadsheets.

A guided **mission arc** (Fire → Strengthen → Remember → Protect → Time it → Reflect) tracks progress in
`localStorage`, ends with a 6-question concept check, and can **export a markdown lab report** of the learner's
latest readings.

## Honest scope (also stated in the app)

- Lab 1 is the published biophysical model (classic 6.3 °C squid-axon parameters).
- Labs 2, 3 and 5 are established *simplified* models; Lab 4 demonstrates a qualitative mechanism
  (bounded-weight interference/replay), not a quantitative consolidation model. Assumptions and failure modes
  are documented in the app's "Model notes & limitations" section. Nothing is diagnostic or clinical; no
  patient data is used.

## Run locally

```bash
npm install
npm run dev      # dev server
npm run build    # production build to dist/
npm run preview  # preview the production build
```

## Verify the models

```bash
npm run verify   # bundles scripts/verify-models.ts with esbuild and runs it in Node
```

Checks include: HH subthreshold/threshold/repetitive-firing behaviour at the exact preset values and the
strength–duration curve; HFS strengthens / LFS weakens / receptors scale expression only; Hopfield recall ≥90%
from 25% noise for all preset patterns with monotonically non-increasing energy; and the Lab 4 replay trade-off
(replay rescues old memories, moderate replay keeps the newest intact, heavy replay trades it off); and the
Lab 5 STDP window/schedules (causal potentiates, anti-causal depresses, alternating/jittered cancel).

## Deploy (pick one, ~2 minutes)

- **Vercel:** import the repo, framework preset "Vite", deploy. No config needed.
- **Netlify:** build command `npm run build`, publish directory `dist`.
- **GitHub Pages:** run `npm run build`, publish `dist/` (set `base` in `vite.config.ts` if serving from a sub-path).

Then follow the in-app **Submission kit**: copy-paste project description, pre-submission checklist,
3 screenshots (HH undershoot, HFS vs LFS, mid-recall), and a 2–3 minute demo video.

## Tech / structure

- React + TypeScript + Vite, custom CSS (no UI framework), Canvas plots (`src/components/Plot.tsx`)
- Pure model modules: `src/models/hodgkinHuxley.ts`, `plasticity.ts`, `hopfield.ts`, `replay.ts`, `stdp.ts`
- Labs: `src/components/SpikeLab.tsx`, `SynapseLab.tsx`, `MemoryLab.tsx`, `ReplayLab.tsx`, `TimingLab.tsx`; shell/quiz/report: `src/App.tsx`

## References

See the References section inside the app (Hodgkin & Huxley 1952; Hebb 1949; Bliss & Lømo 1973;
Malenka & Bear 2004; Lüscher & Malenka 2012; Artola et al. 1990; Shouval et al. 2002; Hopfield 1982;
McClelland et al. 1995; French 1999; Rasch & Born 2013; Markram et al. 1997; Bi & Poo 1998;
Song, Miller & Poo 2000; Pfister & Gerstner 2006; Kandel et al., *Principles of Neural Science*).
Verify citations against your library before submitting.
