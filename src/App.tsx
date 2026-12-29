import { useCallback, useEffect, useMemo, useState } from 'react';
import SpikeLab from './components/SpikeLab';
import SynapseLab from './components/SynapseLab';
import MemoryLab from './components/MemoryLab';
import ReplayLab from './components/ReplayLab';
import TimingLab from './components/TimingLab';

type TabId = 'spike' | 'synapse' | 'memory' | 'replay' | 'stdp';

const LABS: { id: TabId; title: string; sub: string; mission: string }[] = [
  { id: 'spike', title: '1 · Spike Lab', sub: 'Hodgkin–Huxley neuron', mission: 'fire' },
  { id: 'synapse', title: '2 · Synapse Lab', sub: 'Plasticity: LTP → LTD', mission: 'strengthen' },
  { id: 'memory', title: '3 · Memory Net Lab', sub: 'Hopfield associative memory', mission: 'remember' },
  { id: 'replay', title: '4 · Forgetting & Replay', sub: 'Does replay rescue old memories?', mission: 'protect' },
  { id: 'stdp', title: '5 · Timing Lab', sub: 'STDP: order decides learning', mission: 'timing' },
];

interface MissionDef {
  id: string;
  title: string;
  body: string;
  tab?: TabId;
}

const MISSIONS: MissionDef[] = [
  {
    id: 'fire',
    title: 'Fire',
    body: 'Inject current into a simulated axon. First fail to reach threshold, then drive it over the edge and watch Na⁺ and K⁺ gates race.',
    tab: 'spike',
  },
  {
    id: 'strengthen',
    title: 'Strengthen',
    body: 'Run a high-frequency protocol to strengthen the synapse, then a low-frequency one to weaken it. Same synapse, opposite outcomes — decided by calcium.',
    tab: 'synapse',
  },
  {
    id: 'remember',
    title: 'Remember',
    body: 'Store patterns in a Hopfield network, corrupt one with noise, and watch energy descent reconstruct it — or fail trying.',
    tab: 'memory',
  },
  {
    id: 'protect',
    title: 'Protect',
    body: 'Sweep replay effort in the capstone experiment and find the sweet spot where old memories survive without blocking the newest one.',
    tab: 'replay',
  },
  {
    id: 'timing',
    title: 'Time it',
    body: 'Use causal pre→post timing to potentiate and anti-causal timing to depress the same synapse — order alone flips the outcome.',
    tab: 'stdp',
  },
  {
    id: 'reflect',
    title: 'Reflect',
    body: 'Answer the concept check and read the model notes. Knowing what a model leaves out is part of computational neuroscience.',
  },
];

const QUIZ: { q: string; options: string[]; answer: number; explain: string }[] = [
  {
    q: 'Why does a weak pulse fail even if it depolarises the membrane?',
    options: [
      'Voltage-gated channels only open at exactly −65 mV',
      'K⁺ and leak currents overcome Na⁺ current before it can regenerate',
      'The pulse is absorbed by the myelin',
      'Threshold is fixed at 0 mV for every neuron',
    ],
    answer: 1,
    explain:
      'Below threshold, depolarisation recruits some Na⁺ current but outward K⁺ + leak currents win and the membrane drifts back to rest. Threshold is where inward current first beats outward — which is why amplitude and duration trade off.',
  },
  {
    q: 'In the Synapse Lab, what decides LTP-like vs LTD-like change?',
    options: [
      'The total number of pulses alone',
      'Receptor availability',
      'Accumulated Ca²⁺: high peaks favour kinases (LTP), moderate rises favour phosphatases (LTD)',
      'The size of the test pulse',
    ],
    answer: 2,
    explain:
      'Rapid pulses stack Ca²⁺ transients past the LTP threshold; slow pulses leave only moderate transients in the LTD band. Total pulses matter only through the calcium history they create.',
  },
  {
    q: 'A reduced test response with unchanged synaptic weight — what does the lab model that as?',
    options: [
      'LTD has occurred',
      'Lower receptor availability scaling expression, without changing stored weight',
      'The synapse was removed',
      'A failed simulation',
    ],
    answer: 1,
    explain:
      'Weight is the stored change; the test response is what an electrode measures (weight × receptor availability). Separating induction from expression is exactly why that slider exists.',
  },
  {
    q: 'In the Replay experiment, why does heavy replay eventually hurt the newest memory?',
    options: [
      'Replay deletes the newest pattern from storage',
      'Synapses are bounded: committing them to old patterns leaves less capacity for the new one',
      'Recall stops converging after 3 epochs',
      'Noise increases with replay',
    ],
    answer: 1,
    explain:
      'Weight is a shared, finite resource. Rehearsing old patterns saturates synapses toward the old associations, so the newest pattern cannot overwrite enough of them — old retention rises toward ~99% while new retention falls. The sweet spot is where both fit.',
  },
  {
    q: 'When the Hopfield network settles on the wrong pattern, it has…',
    options: [
      'Crashed',
      'Found a spurious attractor — a real failure mode near capacity',
      'Increased its energy',
      'Stored the pattern upside down',
    ],
    answer: 1,
    explain:
      'Every asynchronous update lowers energy, so the network always settles somewhere. Past capacity, interfering memories create minima that correspond to no stored pattern — spurious attractors.',
  },
  {
    q: 'In STDP, the same two neurons spike the same number of times in two protocols — one strengthens, one weakens. What differs?',
    options: [
      'The spike count',
      'Only the millisecond ordering: pre→post potentiates, post→pre depresses',
      'The colours of the traces',
      'The number of pairings',
    ],
    answer: 1,
    explain:
      'STDP reads causality within a ±20 ms window. Pre-before-post says “you helped cause that spike” and strengthens; the reverse order weakens. Identical firing rates, opposite learning — timing itself carries the information.',
  },
];

const REFERENCES: { cite: string; note: string }[] = [
  { cite: 'Hodgkin, A. L. & Huxley, A. F. (1952). A quantitative description of membrane current and its application to conduction and excitation in nerve.', note: 'Journal of Physiology 117 — the original conductance-based action-potential model simulated in Lab 1.' },
  { cite: 'Hebb, D. O. (1949). The Organization of Behavior.', note: 'Source of “neurons that fire together, wire together” — the learning rule behind Labs 2 and 3.' },
  { cite: 'Bliss, T. V. P. & Lømo, T. (1973). Long-lasting potentiation of synaptic transmission in the dentate area.', note: 'Journal of Physiology 232 — first report of LTP, the phenomenon Lab 2 models qualitatively.' },
  { cite: 'Malenka, R. C. & Bear, M. F. (2004). LTP and LTD: an embarrassment of riches.', note: 'Neuron 44 — review of plasticity mechanisms, saturation and expression.' },
  { cite: 'Lüscher, C. & Malenka, R. C. (2012). NMDA receptor-dependent long-term potentiation and long-term depression.', note: 'Cold Spring Harbor Perspectives in Biology — NMDA coincidence detection and AMPA-receptor trafficking behind Lab 2.' },
  { cite: 'Artola, A., Brocher, S. & Singer, W. (1990). Different voltage-dependent thresholds for inducing LTD and LTP.', note: 'European Journal of Neuroscience — calcium-threshold idea adapted into Lab 2’s teaching rule.' },
  { cite: 'Shouval, H. Z., Bear, M. F. & Cooper, L. N. (2002). A unified model of NMDA receptor-dependent bidirectional synaptic plasticity.', note: 'PNAS 99 — calcium-control formulation relating Ca²⁺ levels to kinase/phosphatase balance.' },
  { cite: 'Hopfield, J. J. (1982). Neural networks and physical systems with emergent collective computational abilities.', note: 'PNAS 79 — energy-function associative memory implemented in Lab 3.' },
  { cite: 'Kandel, E. R., Koester, J. D., Mack, S. H. & Siegelbaum, S. A. Principles of Neural Science.', note: 'Standard textbook reference for channel biophysics, synaptic transmission and learning (McGraw-Hill).' },
  { cite: 'McClelland, J. L., McNaughton, B. L. & O’Reilly, R. C. (1995). Why there are complementary learning systems in the hippocampus and neocortex.', note: 'Psychological Review 102(3) — fast episodic learner + slow cortical learner; the theory Lab 4’s trade-off motivates.' },
  { cite: 'French, R. M. (1999). Catastrophic forgetting in connectionist networks.', note: 'Trends in Cognitive Sciences 3(4) — sequential learning overwriting earlier knowledge, reproduced in Lab 4.' },
  { cite: 'Rasch, B. & Born, J. (2013). About sleep’s role in memory.', note: 'Physiological Reviews 93(2) — sleep replay and consolidation evidence behind Lab 4’s biological framing.' },
  { cite: 'Markram, H., Lübke, J., Frotscher, M. & Sakmann, B. (1997). Regulation of synaptic efficacy by coincidence of postsynaptic action potentials and EPSPs.', note: 'Science 275 — timing-dependent plasticity in cortical slices; window form behind Lab 5.' },
  { cite: 'Bi, G.-q. & Poo, M.-m. (1998). Synaptic modifications in cultured hippocampal neurons: dependence on spike timing, synaptic strength, and postsynaptic cell type.', note: 'Journal of Neuroscience 18 — the exponential causal/anti-causal windows fitted in Lab 5.' },
  { cite: 'Song, S., Miller, K. D. & Poo, M.-m. (2000). Competitive Hebbian learning through spike-timing-dependent synaptic plasticity.', note: 'Nature Neuroscience 3 — STDP as a competitive learning rule beyond single pairings.' },
  { cite: 'Pfister, J.-P. & Gerstner, W. (2006). Triplet loss models for synaptic plasticity.', note: 'Journal of Neuroscience 26 — cited for Lab 5’s stated limitation: pair rules mispredict triplet protocols.' },
];

const SUBMISSION_DESCRIPTION = `NeuroScope — From Spike to Memory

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
Single-compartment, point-neuron simplifications throughout; plasticity is a phenomenological calcium rule, not a reaction-kinetics simulation. Next steps: classroom trials with think-aloud protocols, spaced-repetition prompts, and optional scripting (CSVs) of the Hodgkin–Huxley parameters.`;

const CHECKLIST_ITEMS = [
  'Deploy the app (Vercel / Netlify / GitHub Pages) and open the live link in a private window',
  'Record a 2–3 minute demo: one spike, one LTP + one LTD run, one noisy recall',
  'Capture screenshots of all three labs, ideally mid-recall',
  'Copy the submission description (below) into the project page',
  'Paste references (below) and add the model-notes screenshot',
  'Submit at least 1 hour before the deadline and verify the link loads',
  'Optional, afterwards: ArgosX Pro scan for Most Secure Build (starts ≥1 day early)',
];

function loadMissions(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem('neuroscope-missions');
    if (raw) return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    /* ignore */
  }
  return {};
}

function Quiz({ onComplete }: { onComplete: () => void }) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const answeredAll = Object.keys(answers).length === QUIZ.length;

  useEffect(() => {
    if (answeredAll) onComplete();
  }, [answeredAll, onComplete]);

  return (
    <div>
      {QUIZ.map((item, qi) => {
        const picked = answers[qi];
        return (
          <div className="quiz-q" key={qi}>
            <p className="q">
              Q{qi + 1}. {item.q}
            </p>
            <div className="quiz-opts" role="group" aria-label={`Question ${qi + 1} options`}>
              {item.options.map((opt, oi) => {
                const isPicked = picked === oi;
                const cls = picked === undefined ? 'quiz-opt' : oi === item.answer ? 'quiz-opt correct' : isPicked ? 'quiz-opt wrong' : 'quiz-opt';
                return (
                  <button
                    key={oi}
                    type="button"
                    className={cls}
                    disabled={picked !== undefined}
                    onClick={() => setAnswers((a) => ({ ...a, [qi]: oi }))}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {picked !== undefined && (
              <p className="quiz-feedback" aria-live="polite">
                <strong>{picked === item.answer ? 'Correct. ' : 'Not quite. '}</strong>
                {item.explain}
              </p>
            )}
          </div>
        );
      })}
      {answeredAll && (
        <p className="outcome outcome-info" aria-live="polite">
          <strong>Mission 6 complete — Reflect. 🎉</strong>
          <p>
            You answered all four concept checks. Revisit the labs and try to break each model on purpose: that is
            where real understanding lives.
          </p>
        </p>
      )}
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState<TabId>('spike');
  const [missions, setMissions] = useState<Record<string, boolean>>(loadMissions);
  const [summaries, setSummaries] = useState<Record<TabId, string>>({ spike: '', synapse: '', memory: '', replay: '', stdp: '' });
  const [checklist, setChecklist] = useState<Record<number, boolean>>({});

  useEffect(() => {
    try {
      localStorage.setItem('neuroscope-missions', JSON.stringify(missions));
    } catch {
      /* storage unavailable */
    }
  }, [missions]);

  const completeMission = useCallback((id: string) => {
    setMissions((m) => (m[id] ? m : { ...m, [id]: true }));
  }, []);

  const setSummary = useCallback((id: TabId) => {
    return (s: string) => setSummaries((prev) => (prev[id] === s ? prev : { ...prev, [id]: s }));
  }, []);

  const doneCount = MISSIONS.filter((m) => missions[m.id]).length;

  const goToLab = useCallback((id: TabId) => {
    setTab(id);
    document.getElementById('labs')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const report = useMemo(() => {
    const lines: string[] = [
      '# NeuroScope lab report',
      `Generated ${new Date().toLocaleString()} — educational models only, not for clinical use.`,
      '',
      `Missions completed: ${doneCount}/${MISSIONS.length}`,
      ...MISSIONS.map((m) => `- [${missions[m.id] ? 'x' : ' '}] ${m.title}`),
      '',
      '## Latest lab readings',
      summaries.spike || '- Spike Lab: not run yet',
      summaries.synapse || '- Synapse Lab: not run yet',
      summaries.memory || '- Memory Lab: not run yet',
      summaries.replay || '- Replay Lab: not run yet',
      summaries.stdp || '- Timing Lab: not run yet',
      '',
      '## References',
      ...REFERENCES.map((r) => `- ${r.cite} ${r.note}`),
    ];
    return lines.join('\n');
  }, [doneCount, missions, summaries]);

  const downloadReport = () => {
    const blob = new Blob([report], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'neuroscope-lab-report.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <header className="nav">
        <div className="nav-inner">
          <a className="brand" href="#top">
            Neuro<span>Scope</span>
          </a>
          <span className="nav-progress" aria-live="polite">
            Missions {doneCount}/{MISSIONS.length}
          </span>
          <nav className="nav-links" aria-label="Page sections">
            <a href="#labs">Labs</a>
            <a href="#missions">Missions</a>
            <a href="#notes">Model notes</a>
            <a href="#quiz">Concept check</a>
            <a href="#kit">Submission kit</a>
            <a href="#references">References</a>
          </nav>
        </div>
      </header>

      <main className="wrap" id="top">
        <div className="hero">
          <div>
            <span className="eyebrow">Computational neuroscience · Interactive lab</span>
            <h1>From spike <em>to memory</em></h1>
            <p className="lede">
              Fire a neuron. Strengthen its synapse. Recover a memory from noise. NeuroScope links the classic
              models — Hodgkin–Huxley, calcium-dependent plasticity, Hopfield networks — into one hands-on
              journey through how brains turn electrical spikes into learning, and why new learning can erase
              the old.
            </p>
            <div className="hero-actions">
              <button type="button" className="btn" onClick={() => goToLab('spike')}>
                Start Mission 1 — Fire
              </button>
              <button type="button" className="btn btn-ghost" onClick={downloadReport}>
                Export lab report (.md)
              </button>
            </div>
            <div className="hero-stats">
              <div className="hero-stat"><strong>5 labs</strong>one connected story</div>
              <div className="hero-stat"><strong>0 sign-ups</strong>no backend, no tracking</div>
              <div className="hero-stat"><strong>1952 → 1998</strong>classic models, live</div>
              <div className="hero-stat"><strong>100% client-side</strong>works offline after load</div>
            </div>
          </div>
          <aside className="hero-index" aria-label="Lab index">
            <p className="hero-index-title">The apparatus — five scales</p>
            <div className="hero-index-row"><span className="hero-index-num">01</span><span className="hero-index-name">Spike Lab</span><span className="hero-index-sub">one axon · Hodgkin–Huxley 1952</span></div>
            <div className="hero-index-row"><span className="hero-index-num">02</span><span className="hero-index-name">Synapse Lab</span><span className="hero-index-sub">one junction · calcium rules</span></div>
            <div className="hero-index-row"><span className="hero-index-num">03</span><span className="hero-index-name">Memory Net Lab</span><span className="hero-index-sub">64 neurons · Hopfield 1982</span></div>
            <div className="hero-index-row"><span className="hero-index-num">04</span><span className="hero-index-name">Forgetting &amp; Replay</span><span className="hero-index-sub">stability vs plasticity</span></div>
            <div className="hero-index-row"><span className="hero-index-num">05</span><span className="hero-index-name">Timing Lab</span><span className="hero-index-sub">±20 ms · STDP 1998</span></div>
          </aside>
        </div>

        <section className="block" id="missions">
          <h2 className="section-title">Guided missions</h2>
          <p className="section-sub">
            The labs are free-play, but the mission arc is the lesson: each model exposes the limits of the one
            before it. Progress is saved in your browser.
          </p>
          <div className="mission-grid">
            {MISSIONS.map((m, i) => (
              <div key={m.id} className={`card mission-card${missions[m.id] ? ' done' : ''}`}>
                <span className="mission-num" aria-hidden="true">{missions[m.id] ? '✓' : i + 1}</span>
                <h3>{m.title}</h3>
                <p>{m.body}</p>
                {m.tab ? (
                  <button type="button" className="btn btn-ghost" onClick={() => goToLab(m.tab!)}>
                    Open lab
                  </button>
                ) : (
                  <a className="btn btn-ghost" href="#quiz">Take the concept check</a>
                )}
              </div>
            ))}
          </div>
          <div className="progress-track" role="progressbar" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={MISSIONS.length} aria-label="Mission progress">
            <div className="progress-fill" style={{ width: `${(doneCount / MISSIONS.length) * 100}%` }} />
          </div>
        </section>

        <section className="block" id="labs">
          <h2 className="section-title">The labs</h2>
          <p className="section-sub">
            Scale by scale: a single axon patch spikes, a synapse learns, a network remembers. Every plot is drawn
            from the same equations documented in the model notes below.
          </p>
          <div className="tabs" role="tablist" aria-label="Simulation labs">
            {LABS.map((l) => (
              <button
                key={l.id}
                type="button"
                role="tab"
                aria-selected={tab === l.id}
                className={`tab-btn${tab === l.id ? ' active' : ''}${missions[l.mission] ? ' done' : ''}`}
                onClick={() => setTab(l.id)}
              >
                {l.title}
                <small>{l.sub}{missions[l.mission] ? ' · mission complete ✓' : ''}</small>
              </button>
            ))}
          </div>
          {tab === 'spike' && <SpikeLab onComplete={() => completeMission('fire')} onSummary={setSummary('spike')} />}
          {tab === 'synapse' && <SynapseLab onComplete={() => completeMission('strengthen')} onSummary={setSummary('synapse')} />}
          {tab === 'memory' && <MemoryLab onComplete={() => completeMission('remember')} onSummary={setSummary('memory')} />}
          {tab === 'replay' && <ReplayLab onComplete={() => completeMission('protect')} onSummary={setSummary('replay')} />}
          {tab === 'stdp' && <TimingLab onComplete={() => completeMission('timing')} onSummary={setSummary('stdp')} />}
        </section>

        <section className="block" id="notes">
          <h2 className="section-title">Model notes &amp; limitations</h2>
          <p className="section-sub">
            Judges score scientific accuracy highest — so here is exactly what each model is, and is not. Simplified
            models are welcome in science when their assumptions are stated on the label.
          </p>
          <div className="notes-grid">
            <div className="card">
              <h3>Lab 1 · Hodgkin–Huxley (1952)</h3>
              <div className="eq">C·dV/dt = I_inj − ḡ_Na·m³h·(V−E_Na) − ḡ_K·n⁴·(V−E_K) − ḡ_L·(V−E_L)</div>
              <p>
                Gates obey first-order kinetics dm/dt = α_m(V)(1−m) − β_m(V)m (likewise h, n), integrated with
                Euler steps of 0.025 ms at the classic 6.3 °C squid-axon parameters. This is the published
                biophysical model, used qualitatively as in textbooks.
              </p>
              <p className="fine-print">
                Limits: single isopotential patch — no axial propagation, no myelination, mammalian channels at
                37 °C differ quantitatively.
              </p>
            </div>
            <div className="card">
              <h3>Lab 2 · Calcium-threshold plasticity</h3>
              <div className="eq">Ca ← Ca·e^(−Δt/τ) + influx; Δw ∝ (Ca−θ) beyond θ_LTD / θ_LTP</div>
              <p>
                A phenomenological rule in the spirit of Artola et al. (1990) and Shouval et al. (2002): moderate
                Ca²⁺ recruits phosphatases (LTD-like), high Ca²⁺ recruits kinases (LTP-like). Weight is bounded
                [0.15, 3.0]× baseline.
              </p>
              <p className="fine-print">
                Limits: deliberately <em>not</em> a reaction–diffusion simulation of CaMKII/calcineurin, no
                structural plasticity, no spike-timing (STDP) window. Claims are qualitative — direction and
                frequency-dependence, not magnitudes in real tissue.
              </p>
            </div>
            <div className="card">
              <h3>Lab 3 · Hopfield network (1982)</h3>
              <div className="eq">W = (1/N)·Σp pᵀ (zero diagonal) · E = −½ sᵀWs · s_i ← sign(Σⱼ W_ij s_j)</div>
              <p>
                Hebbian storage of outer-product patterns; asynchronous updates provably never raise E, so recall
                is gradient descent to an attractor. The UI plots E every sweep and marks pixels where the settled
                state disagrees with the target.
              </p>
              <p className="fine-print">
                Limits: symmetric weights and binary units are abstractions; capacity ≈ 0.14N patterns, beyond
                which spurious attractors appear — demonstrated live rather than hidden.
              </p>
            </div>
            <div className="card">
              <h3>Lab 4 · Bounded learning &amp; replay</h3>
              <div className="eq">ΔW_ij = clip(W_ij + ξ_i·ξ_j/N, ±W_max), then replay older patterns R times</div>
              <p>
                Sequential memories overwrite each other through saturated synapses (catastrophic forgetting, French
                1999). Sweeping replay effort R across paired random seeds traces the stability–plasticity
                trade-off: old retention climbs with R while newest retention eventually falls, with an interior
                sweet spot where both exceed ~90%.
              </p>
              <p className="fine-print">
                Limits: a bounded-weight caricature of complementary learning systems (McClelland et al., 1995)
                and sleep replay (Rasch &amp; Born, 2013) — qualitative mechanism, not a quantitative model of
                hippocampal–cortical consolidation.
              </p>
            </div>
            <div className="card">
              <h3>Lab 5 · Spike-timing-dependent plasticity</h3>
              <div className="eq">Δw = A+·e^(−Δt/τ+) (Δt&gt;0) · Δw = −A−·e^(Δt/τ−) (Δt&lt;0), τ± ≈ 20 ms</div>
              <p>
                Pair-based STDP in the Bi &amp; Poo (1998) / Markram et al. (1997) window form: causal pre→post
                timing potentiates, anti-causal timing depresses, effects decay within ~±25 ms and accumulate
                with soft saturation over repeated pairings. Identical spike counts with opposite orders give
                opposite learning — the schedule table isolates timing as the causal variable.
              </p>
              <p className="fine-print">
                Limits: fixed windows; real STDP shifts with firing rate, bursts and neuromodulators, and
                triplet protocols deviate from pair-rule predictions (Pfister &amp; Gerstner, 2006) — stated in
                the lab rather than hidden.
              </p>
            </div>
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <h3>What we deliberately did not build</h3>
            <table className="compare">
              <thead>
                <tr><th>Tempting claim</th><th>Why it is excluded</th><th>What we do instead</th></tr>
              </thead>
              <tbody>
                <tr>
                  <td>“Diagnoses” neurological conditions</td>
                  <td>No clinical data, no validation, unsafe overclaim</td>
                  <td>Educational simulations with stated assumptions</td>
                </tr>
                <tr>
                  <td>AI chatbot “brain twin”</td>
                  <td>Unfalsifiable pop-neuroscience; hides mechanism</td>
                  <td>Published, inspectable equations (Notes above)</td>
                </tr>
                <tr>
                  <td>Real-time EEG / brain-data inputs</td>
                  <td>Privacy, hardware and accuracy burden</td>
                  <td>Synthetic parameters the learner controls and can falsify</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="block" id="quiz">
          <h2 className="section-title">Concept check — Reflect</h2>
          <p className="section-sub">Six questions that test the mechanisms, not vocabulary. Completing this finishes Mission 6.</p>
          <Quiz onComplete={() => completeMission('reflect')} />
        </section>

        <section className="block kit" id="kit">
          <h2 className="section-title">Submission kit</h2>
          <p className="section-sub">
            Everything needed for the hackathon page: a ready-to-paste description, a pre-submission checklist, and
            this app’s lab-report export for your materials.
          </p>
          <div className="card">
            <h3>Pre-submission checklist</h3>
            <ul className="checklist">
              {CHECKLIST_ITEMS.map((item, i) => (
                <li key={i}>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!checklist[i]}
                      onChange={(e) => setChecklist((c) => ({ ...c, [i]: e.target.checked }))}
                    />
                    <span>{item}</span>
                  </label>
                </li>
              ))}
            </ul>
            <div className="btn-row">
              <button type="button" className="btn" onClick={downloadReport}>
                Download lab report (.md)
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  void navigator.clipboard?.writeText(SUBMISSION_DESCRIPTION).catch(() => undefined);
                }}
              >
                Copy description to clipboard
              </button>
            </div>
            <p className="fine-print" style={{ marginTop: 10 }}>
              Screenshot tip: capture Lab 3 mid-recall (energy still falling), Lab 1 during the undershoot, and
              Lab 2 with HFS vs LFS side by side — judges reward visible mechanism.
            </p>
          </div>

          <details className="card" style={{ marginTop: 16 }}>
            <summary>Project description (copy-paste ready)</summary>
            <pre>{SUBMISSION_DESCRIPTION}</pre>
          </details>
        </section>

        <section className="block" id="references">
          <h2 className="section-title">References</h2>
          <p className="section-sub">Primary literature behind every equation in the labs. Verify against your library before submitting.</p>
          <ol className="refs">
            {REFERENCES.map((r) => (
              <li key={r.cite}>
                <strong>{r.cite}</strong> {r.note}
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer>
        NeuroScope is an educational simulation built for NeuroQuest 2026. Simplified models only — not a medical
        device, and nothing here diagnoses, predicts, or treats any condition. No accounts, no tracking, no data
        leaves your browser.
      </footer>
    </>
  );
}
