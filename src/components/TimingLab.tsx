import { useEffect, useMemo, useRef, useState } from 'react';
import Plot from './Plot';
import { SCHEDULES, accumulateWeight, computeWindow, outcomeFor, runSchedule, windowDelta } from '../models/stdp';
import { downloadText, toCsv } from '../utils/download';

interface Props {
  onComplete: () => void;
  onSummary?: (s: string) => void;
}

const PRESETS = [
  { label: 'Causal +10 ms', dt: 10, pairs: 60, hint: 'pre → post, strengthens' },
  { label: 'Anti-causal −10 ms', dt: -10, pairs: 60, hint: 'post → pre, weakens' },
  { label: 'Tight causal +2 ms', dt: 2, pairs: 60, hint: 'near-zero timing, strongest' },
  { label: 'Wide causal +20 ms', dt: 20, pairs: 60, hint: 'late post, weaker effect' },
];

export default function TimingLab({ onComplete, onSummary }: Props) {
  const [dt, setDt] = useState(10);
  const [pairs, setPairs] = useState(60);
  const [seenPot, setSeenPot] = useState(false);
  const [seenDep, setSeenDep] = useState(false);
  const completedRef = useRef(false);

  const windowPts = useMemo(() => computeWindow(), []);
  const weight = useMemo(() => accumulateWeight(new Array<number>(pairs).fill(dt)), [dt, pairs]);
  const single = windowDelta(dt);
  const outcome = outcomeFor(weight);
  const absDt = Math.max(1, Math.abs(dt));

  const schedules = useMemo(
    () => SCHEDULES.map((s) => ({ ...s, w: runSchedule(s.id, absDt, pairs) })),
    [absDt, pairs],
  );

  useEffect(() => {
    if (weight > 1.15) setSeenPot(true);
    if (weight < 0.85) setSeenDep(true);
  }, [weight]);

  useEffect(() => {
    if (seenPot && seenDep && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  }, [seenPot, seenDep, onComplete]);

  useEffect(() => {
    onSummary?.(
      `Timing Lab — Δt=${dt > 0 ? '+' : ''}${dt} ms × ${pairs} pairings → weight ${weight.toFixed(2)}× (${outcome.title}).`,
    );
  }, [dt, pairs, weight, outcome.title, onSummary]);

  const postX = 260 + Math.max(-20, Math.min(20, dt)) * 8;

  return (
    <>
      <div className="lab-grid">
        <section className="card controls" aria-label="Timing Lab controls">
          <h3>Spike timing</h3>
          <label className="slider-row">
            <span>
              Δt = t_post − t_pre <strong>{dt > 0 ? '+' : ''}{dt.toFixed(1)} ms</strong>
            </span>
            <input type="range" min={-20} max={20} step={0.5} value={dt} onChange={(e) => setDt(+e.target.value)} aria-label="Timing difference in milliseconds, positive means pre before post" />
          </label>
          <label className="slider-row">
            <span>Pairings repeated <strong>{pairs}×</strong></span>
            <input type="range" min={10} max={120} step={10} value={pairs} onChange={(e) => setPairs(+e.target.value)} aria-label="Number of repeated spike pairings" />
          </label>
          <div className="preset-grid">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className="preset-btn"
                onClick={() => {
                  setDt(p.dt);
                  setPairs(p.pairs);
                }}
              >
                {p.label}
                <small>{p.hint}</small>
              </button>
            ))}
          </div>
          <div className="mission-check" aria-live="polite">
            <p className="mission-check-title">Mission 5 progress</p>
            <p>{seenPot ? '✅' : '⬜'} Potentiate by causal timing (pre → post)</p>
            <p>{seenDep ? '✅' : '⬜'} Depress by anti-causal timing (post → pre)</p>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() =>
              downloadText(
                'stdp-window.csv',
                toCsv([['dt_ms', 'delta_w_pct_per_pairing'], ...windowPts.map((p) => [p.dtMs, p.deltaPct.toFixed(4)])]),
              )
            }
          >
            Download window CSV
          </button>
          <p className="fine-print">
            One pairing changes the synapse by under 1% — biology learns timing by repetition, which is why the
            pairings slider matters as much as Δt.
          </p>
        </section>

        <section className="card viz" aria-label="Spike timing diagram and STDP window">
          <div className="stat-row">
            <div className="stat"><span>Single pairing Δw</span><strong>{single > 0 ? '+' : ''}{single.toFixed(2)}%</strong></div>
            <div className="stat"><span>After {pairs} pairings</span><strong>{weight.toFixed(2)}×</strong></div>
            <div className="stat"><span>Net change</span><strong>{weight >= 1 ? '+' : ''}{((weight - 1) * 100).toFixed(0)}%</strong></div>
          </div>

          <svg viewBox="0 0 520 150" className="synapse-svg" role="img" aria-label={`Pre and post spike timeline with post spike ${dt} milliseconds relative to pre`}>
            <line x1="30" y1="46" x2="490" y2="46" stroke="rgba(148,163,184,0.35)" strokeWidth="1.5" />
            <line x1="30" y1="106" x2="490" y2="106" stroke="rgba(148,163,184,0.35)" strokeWidth="1.5" />
            <line x1={postX} y1="58" x2="260" y2="58" stroke="#fbbf24" strokeWidth="2" />
            <text x="480" y="26" textAnchor="end" fill="#94a3b8" fontSize="13">×{pairs} pairings</text>
            <line x1="260" y1="18" x2="260" y2="46" stroke="#22d3ee" strokeWidth="4" strokeLinecap="round" />
            <circle cx="260" cy="14" r="5" fill="#22d3ee" />
            <text x="212" y="18" fill="#a5f3fc" fontSize="14" fontWeight="700">PRE</text>
            <line x1={postX} y1="78" x2={postX} y2="106" stroke="#a78bfa" strokeWidth="4" strokeLinecap="round" />
            <circle cx={postX} cy="74" r="5" fill="#a78bfa" />
            <text x={Math.min(452, postX + 10)} y="78" fill="#ddd6fe" fontSize="14" fontWeight="700">POST</text>
            <text x={260 + (postX - 260) / 2} y="52" textAnchor="middle" fill="#fde68a" fontSize="13">
              Δt = {dt > 0 ? '+' : ''}{dt.toFixed(1)} ms
            </text>
            {[100, 180, 340, 420].map((x) => (
              <text key={x} x={x} y="140" textAnchor="middle" fill="#64748b" fontSize="12">
                {Math.round((x - 260) / 8)} ms
              </text>
            ))}
          </svg>

          <Plot
            height={240}
            xLabel="Δt = t_post − t_pre (ms)"
            yLabel="Δw per pairing (%)"
            xTickLabels={windowPts.map((p) => String(p.dtMs))}
            ariaLabel={`STDP window: positive for causal timing, negative for anti-causal, decaying to near zero by 25 milliseconds. Current single pairing effect ${single.toFixed(2)} percent.`}
            series={[{ label: 'STDP window (Bi & Poo form)', color: '#22d3ee', data: windowPts.map((p) => p.deltaPct) }]}
          />
          <div className="outcome outcome-info" aria-live="polite">
            <strong>{outcome.title}</strong>
            <p>{outcome.detail}</p>
          </div>
        </section>

        <aside className="card explain" aria-label="STDP explanation">
          <h3>Why timing, not just rate?</h3>
          <p>
            Lab 2 changed synapses by changing <strong>how often</strong> spikes arrive. STDP adds <strong>when</strong>:
            the same two neurons, the same spike counts, opposite outcomes — decided purely by order within
            ±20 ms. In biology, NMDA-receptor coincidence detection reads exactly this causal signature.
          </p>
          <h3>Reading the window</h3>
          <ul className="explain-list">
            <li><strong>Right side (Δt &gt; 0):</strong> pre caused post → strengthen (<em>“fire together, wire together”</em> with an arrow of time).</li>
            <li><strong>Left side (Δt &lt; 0):</strong> post fired first — pre did not cause it → weaken.</li>
            <li><strong>Near zero:</strong> strongest effect; by ±25 ms the window is nearly shut.</li>
            <li><strong>Slight LTD dominance</strong> (|A−| &gt; A+) is why jittered timing drifts weakly downward.</li>
          </ul>
          <p className="fine-print">
            Limits: pair-based rule with fixed windows. Real synapses shift these windows with rates, bursts and
            neuromodulators, and triplet protocols deviate from pair predictions (Pfister &amp; Gerstner, 2006) —
            the pair rule is the scaffold, not the whole story.
          </p>
        </aside>
      </div>

      <section className="card" style={{ marginTop: 18 }} aria-label="Protocol schedule experiment">
        <h3>Experiment: does order survive repetition?</h3>
        <p className="fine-print" style={{ marginBottom: 12 }}>
          Final weight after {pairs} pairings at |Δt| = {absDt.toFixed(1)} ms under four schedules. Only the
          ordering changes — spike counts are identical, so any difference is pure timing information.
        </p>
        <table className="compare">
          <thead>
            <tr><th>Schedule</th><th>Pattern</th><th>Final weight</th><th>Change</th></tr>
          </thead>
          <tbody>
            {schedules.map((s) => (
              <tr key={s.id}>
                <td>{s.label}</td>
                <td>{s.detail}</td>
                <td>{s.w.toFixed(2)}×</td>
                <td>{s.w >= 1 ? '+' : ''}{((s.w - 1) * 100).toFixed(0)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="btn-row" style={{ marginTop: 14 }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() =>
              downloadText(
                'stdp-schedules.csv',
                toCsv([
                  ['schedule', 'abs_dt_ms', 'pairings', 'final_weight'],
                  ...schedules.map((s) => [s.id, absDt.toFixed(1), pairs, s.w.toFixed(4)]),
                ]),
              )
            }
          >
            Download schedules CSV
          </button>
        </div>
      </section>
    </>
  );
}
