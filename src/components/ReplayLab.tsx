import { useEffect, useMemo, useRef, useState } from 'react';
import Plot from './Plot';
import { REPLAY_EFFORTS, runReplayExperiment, sweetSpot } from '../models/replay';
import { downloadText, toCsv } from '../utils/download';

interface Props {
  onComplete: () => void;
  onSummary?: (s: string) => void;
}

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const pm = (mean: number, sem: number) => `${pct(mean)} ± ${(sem * 100).toFixed(1)}`;

export default function ReplayLab({ onComplete, onSummary }: Props) {
  const [patternCount, setPatternCount] = useState(5);
  const [weightBound, setWeightBound] = useState(0.12);
  const [epochsNew, setEpochsNew] = useState(8);
  const [noise, setNoise] = useState(0.2);
  const [seedCount, setSeedCount] = useState(12);
  const [focusIdx, setFocusIdx] = useState(0);
  const completedRef = useRef(false);

  const points = useMemo(
    () =>
      runReplayExperiment(
        { patternCount, weightBound, epochsNew, noise },
        Array.from({ length: seedCount }, (_, i) => (i + 1) * 7919),
      ),
    [patternCount, weightBound, epochsNew, noise, seedCount],
  );
  const sweet = useMemo(() => sweetSpot(points), [points]);
  const sweetIdx = points.findIndex((p) => p.replayEpochs === sweet.replayEpochs);
  const focus = points[Math.min(focusIdx, points.length - 1)];
  const baseline = points[0];
  const heavy = points[points.length - 1];

  useEffect(() => {
    if (Math.abs(focusIdx - sweetIdx) <= 1 && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  }, [focusIdx, sweetIdx, onComplete]);

  useEffect(() => {
    onSummary?.(
      `Replay Lab — ${patternCount} patterns, bound ±${weightBound.toFixed(2)}: no replay old=${pct(baseline.oldMean)} new=${pct(baseline.newMean)}; sweet spot replay=${sweet.replayEpochs} old=${pct(sweet.oldMean)} new=${pct(sweet.newMean)}.`,
    );
  }, [patternCount, weightBound, baseline, sweet, onSummary]);

  const brief = useMemo(() => {
    const lines = [
      '# NeuroScope Lab 4 — Forgetting & Replay: research brief',
      '',
      '## Question',
      'When a network learns memories sequentially with bounded (saturating) synapses, does replaying older memories protect them from being overwritten by newer learning — and what does replay cost the new memory?',
      '',
      '## Method',
      `- Substrate: 64-neuron binary Hopfield-style attractor network, random ±1 patterns.`,
      `- Learning: bounded additive Hebbian updates, ΔW_ij = clip(W_ij + ξ_i·ξ_j/N, ±${weightBound.toFixed(2)}), zero diagonal.`,
      `- Protocol: ${patternCount} patterns learned sequentially (${epochsNew} passes each). After each new pattern, all older patterns are replayed for R extra passes (R swept: ${REPLAY_EFFORTS.join(', ')}).`,
      `- Test: recall from cues with ${Math.round(noise * 100)}% of pixels flipped, averaged over ${seedCount} seeds (paired: same patterns at every R). Shaded bands are mean ± SEM.`,
      '',
      '## Results',
      '| Replay epochs | Old memories (mean ± SEM) | Newest memory (mean ± SEM) |',
      '|---|---|---|',
      ...points.map((p) => `| ${p.replayEpochs} | ${pm(p.oldMean, p.oldSem)} | ${pm(p.newMean, p.newSem)} |`),
      '',
      '## Interpretation',
      `Without replay, old memories fall to ${pct(baseline.oldMean)} while the newest is learned almost perfectly (${pct(baseline.newMean)}) — later learning overwrites the synapses earlier memories need (catastrophic forgetting in miniature).`,
      `Replay rescues them: at the sweet spot (R=${sweet.replayEpochs}) both old (${pct(sweet.oldMean)}) and new (${pct(sweet.newMean)}) memories are retained. But heavy replay (R=${heavy.replayEpochs}) pushes old retention to ${pct(heavy.oldMean)} while the newest memory drops to ${pct(heavy.newMean)} — the same synaptic resources cannot be maximally committed to both. This stability–plasticity trade-off is the core dilemma that complementary learning systems (fast episodic learner + slow cortical learner) and sleep replay are hypothesised to address in the brain.`,
      '',
      '## Limitations',
      'Random patterns, a single network, bounded-weight caricature of synaptic saturation, and no separate consolidation system — this demonstrates the trade-off mechanism, it does not model hippocampal–cortical dynamics quantitatively.',
      '',
      '## References',
      '- Hopfield, J. J. (1982). Neural networks and physical systems with emergent collective computational abilities. PNAS 79.',
      '- McClelland, J. L., McNaughton, B. L. & O’Reilly, R. C. (1995). Why there are complementary learning systems in the hippocampus and neocortex. Psychological Review 102(3), 419–457.',
      '- French, R. M. (1999). Catastrophic forgetting in connectionist networks. Trends in Cognitive Sciences 3(4), 128–135.',
      '- Rasch, B. & Born, J. (2013). About sleep’s role in memory. Physiological Reviews 93(2), 681–766.',
    ];
    return lines.join('\n');
  }, [weightBound, patternCount, epochsNew, noise, seedCount, points, baseline, sweet, heavy]);

  const nearSweet = Math.abs(focusIdx - sweetIdx) <= 1;

  return (
    <>
      <div className="lab-grid">
        <section className="card controls" aria-label="Replay Lab controls">
          <h3>Sequential learning setup</h3>
          <label className="slider-row">
            <span>Memories learned <strong>{patternCount}</strong></span>
            <input type="range" min={3} max={6} step={1} value={patternCount} onChange={(e) => setPatternCount(+e.target.value)} aria-label="Number of sequentially learned patterns" />
          </label>
          <label className="slider-row">
            <span>Weight bound <strong>±{weightBound.toFixed(2)}</strong></span>
            <input type="range" min={0.06} max={0.4} step={0.01} value={weightBound} onChange={(e) => setWeightBound(+e.target.value)} aria-label="Synaptic weight saturation bound" />
          </label>
          <label className="slider-row">
            <span>Learning passes per new pattern <strong>{epochsNew}</strong></span>
            <input type="range" min={4} max={16} step={1} value={epochsNew} onChange={(e) => setEpochsNew(+e.target.value)} aria-label="Learning passes per new pattern" />
          </label>
          <label className="slider-row">
            <span>Cue corruption <strong>{Math.round(noise * 100)}%</strong></span>
            <input type="range" min={0} max={0.35} step={0.01} value={noise} onChange={(e) => setNoise(+e.target.value)} aria-label="Test cue corruption fraction" />
          </label>
          <label className="slider-row">
            <span>Seeds averaged <strong>{seedCount}</strong></span>
            <input type="range" min={4} max={20} step={2} value={seedCount} onChange={(e) => setSeedCount(+e.target.value)} aria-label="Number of random seeds averaged" />
          </label>
          <label className="slider-row">
            <span>Replay effort to test <strong>{focus ? focus.replayEpochs : 0} epochs</strong></span>
            <input type="range" min={0} max={REPLAY_EFFORTS.length - 1} step={1} value={focusIdx} onChange={(e) => setFocusIdx(+e.target.value)} aria-label="Replay effort to test, in epochs" />
          </label>
          {focus && (
            <p className="fine-print" aria-live="polite">
              At R={focus.replayEpochs}: old memories <strong style={{ color: '#171d24' }}>{pct(focus.oldMean)}</strong>, newest{' '}
              <strong style={{ color: '#171d24' }}>{pct(focus.newMean)}</strong>.
            </p>
          )}
          <div className="mission-check" aria-live="polite">
            <p className="mission-check-title">Mission 4 progress</p>
            <p>{nearSweet ? '✅' : '⬜'} Find the replay sweet spot (within 1 epoch) — where old and new are both retained</p>
          </div>
          <p className="fine-print">
            Tighten the weight bound and forgetting gets worse — that is the point. Bounded synapses cannot keep
            everything; something has to give.
          </p>
        </section>

        <section className="card viz" aria-label="Retention versus replay effort plot">
          <div className="stat-row">
            <div className="stat"><span>Sweet spot (replay)</span><strong>{sweet.replayEpochs} epochs</strong></div>
            <div className="stat"><span>Old retained there</span><strong>{pct(sweet.oldMean)}</strong></div>
            <div className="stat"><span>New retained there</span><strong>{pct(sweet.newMean)}</strong></div>
          </div>
          <Plot
            height={290}
            xLabel="Replay epochs after each new pattern"
            yLabel="Recall accuracy"
            yMin={0}
            yMax={1}
            xTickLabels={REPLAY_EFFORTS.map((e) => String(e))}
            ariaLabel={`Old memory retention rises from ${pct(baseline.oldMean)} with no replay to ${pct(heavy.oldMean)} with heavy replay, while newest memory falls from ${pct(baseline.newMean)} to ${pct(heavy.newMean)}. Sweet spot at ${sweet.replayEpochs} epochs.`}
            series={[
              {
                label: 'Old memories',
                color: '#0e7a67',
                data: points.map((p) => p.oldMean),
                upper: points.map((p) => Math.min(1, p.oldMean + p.oldSem)),
                lower: points.map((p) => Math.max(0, p.oldMean - p.oldSem)),
              },
              {
                label: 'Newest memory',
                color: '#c08a06',
                data: points.map((p) => p.newMean),
                upper: points.map((p) => Math.min(1, p.newMean + p.newSem)),
                lower: points.map((p) => Math.max(0, p.newMean - p.newSem)),
              },
            ]}
          />
          <div className="outcome outcome-info" aria-live="polite">
            <strong>
              {focus
                ? `Testing R=${focus.replayEpochs}: old ${pct(focus.oldMean)}, newest ${pct(focus.newMean)}`
                : ''}
            </strong>
            <p>
              {nearSweet
                ? 'You are at the sweet spot: replay has rescued the old memories without yet crowding out the new one. Move to R=6 and watch the newest memory pay for it.'
                : focusIdx === 0
                  ? 'With no replay the newest memory is perfect but old ones have been overwritten down to ' +
                    pct(baseline.oldMean) +
                    '. Raise replay effort and watch the teal curve climb.'
                  : 'Too much replay rehearses the past at the expense of the present. The brain’s answer — a fast learner plus a slow consolidator, with sleep replay — exists precisely because one learning rate cannot do both.'}
            </p>
          </div>
        </section>

        <aside className="card explain" aria-label="Stability plasticity explanation">
          <h3>The stability–plasticity dilemma</h3>
          <p>
            A learner must stay plastic enough to acquire the new, yet stable enough not to erase the old. With
            bounded synapses the conflict is mechanical: weights used by the newest pattern are weights the old
            patterns can no longer use for free.
          </p>
          <h3>Biological echoes</h3>
          <ul className="explain-list">
            <li><strong>Complementary learning systems</strong> (McClelland et al., 1995): a fast episodic learner (hippocampus) interleaves training for a slow cortical learner.</li>
            <li><strong>Sleep replay</strong>: hippocampal sequences are reactivated during sleep, rehearsing recent learning without new interference (Rasch &amp; Born, 2013).</li>
            <li><strong>Catastrophic forgetting</strong> (French, 1999): sequential training in connectionist nets overwrites earlier knowledge — the failure this lab reproduces.</li>
          </ul>
          <p className="fine-print">
            Limits: random toy patterns, one network, saturation as a hard clip. The claim is qualitative — replay
            moves retention along a trade-off curve with an interior sweet spot — not a quantitative model of sleep.
          </p>
        </aside>
      </div>

      <section className="card" style={{ marginTop: 18 }} aria-label="Replay experiment results and research brief">
        <h3>Results table &amp; auto-generated research brief</h3>
        <table className="compare">
          <thead>
            <tr><th>Replay epochs</th><th>Old memories (mean ± SEM)</th><th>Newest memory (mean ± SEM)</th></tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.replayEpochs} style={p.replayEpochs === sweet.replayEpochs ? { background: 'rgba(14,122,103,0.12)' } : undefined}>
                <td>{p.replayEpochs}{p.replayEpochs === sweet.replayEpochs ? ' ← sweet spot' : ''}</td>
                <td>{pm(p.oldMean, p.oldSem)}</td>
                <td>{pm(p.newMean, p.newSem)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="btn-row" style={{ marginTop: 14 }}>
          <button type="button" className="btn" onClick={() => downloadText('neuroscope-replay-brief.md', brief, 'text/markdown;charset=utf-8')}>
            Download research brief (.md)
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() =>
              downloadText(
                'replay-sweep.csv',
                toCsv([
                  ['replay_epochs', 'old_mean', 'old_sem', 'new_mean', 'new_sem', 'pattern_count', 'weight_bound', 'epochs_new', 'noise', 'seeds'],
                  ...points.map((p) => [
                    p.replayEpochs, p.oldMean.toFixed(4), p.oldSem.toFixed(4), p.newMean.toFixed(4), p.newSem.toFixed(4),
                    patternCount, weightBound.toFixed(2), epochsNew, noise.toFixed(2), seedCount,
                  ]),
                ]),
              )
            }
          >
            Download sweep CSV
          </button>
        </div>
        <p className="fine-print" style={{ marginTop: 10 }}>
          The brief regenerates from your current parameters — method, results table and interpretation ready to
          paste into your submission materials.
        </p>
      </section>
    </>
  );
}
