import { useEffect, useMemo, useRef, useState } from 'react';
import Plot from './Plot';
import {
  GRID,
  N,
  PRESET_PATTERNS,
  corrupt,
  recall,
  rowsToPattern,
  trainHopfield,
  type Pattern,
} from '../models/hopfield';
import { downloadText, toCsv } from '../utils/download';

interface Props {
  onComplete: () => void;
  onSummary?: (s: string) => void;
}

const CUSTOM_ID = 'custom';
const PRESET_IDS = Object.keys(PRESET_PATTERNS);

function patternFor(id: string, custom: Pattern): Pattern {
  return id === CUSTOM_ID ? custom : rowsToPattern(PRESET_PATTERNS[id].rows);
}

function MiniGrid({ pattern, dim }: { pattern: Pattern; dim?: boolean }) {
  return (
    <div className={`mini-grid${dim ? ' dim' : ''}`} aria-hidden="true">
      {pattern.map((v, i) => (
        <span key={i} className={v > 0 ? 'cell-on' : 'cell-off'} />
      ))}
    </div>
  );
}

export default function MemoryLab({ onComplete, onSummary }: Props) {
  const [selected, setSelected] = useState<string>('A');
  const [included, setIncluded] = useState<string[]>([...PRESET_IDS]);
  const [custom, setCustom] = useState<Pattern>(() => rowsToPattern(PRESET_PATTERNS.heart.rows));
  const [noise, setNoise] = useState(0.25);
  const [runSeed, setRunSeed] = useState(3);
  const [sweep, setSweep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const completedRef = useRef(false);
  const weightCanvasRef = useRef<HTMLCanvasElement>(null);

  const target = useMemo(() => patternFor(selected, custom), [selected, custom]);

  const trainPatterns = useMemo(
    () => included.map((id) => patternFor(id, custom)),
    [included, custom],
  );
  const W = useMemo(() => trainHopfield(trainPatterns), [trainPatterns]);

  const corrupted = useMemo(() => corrupt(target, noise, runSeed * 997 + 13), [target, noise, runSeed]);
  const result = useMemo(
    () => recall(W, corrupted, target, runSeed * 31 + 5),
    [W, corrupted, target, runSeed],
  );

  // Capacity experiment: add stored patterns one at a time and measure recall of the
  // selected pattern (or the last stored one) across noise levels, averaged over 2 seeds.
  const capacitySweep = useMemo(() => {
    const noises = [0.15, 0.25, 0.35];
    return included.map((_, k) => {
      const subsetIds = included.slice(0, k + 1);
      const subset = subsetIds.map((id) => patternFor(id, custom));
      const Wt = trainHopfield(subset);
      const tgt = subsetIds.includes(selected) ? target : subset[subset.length - 1];
      const cells = noises.map((nz) => {
        const accs = [11, 23].map(
          (sd) => recall(Wt, corrupt(tgt, nz, sd * 997 + 13), tgt, sd * 31 + 5).accuracy,
        );
        return accs.reduce((a, b) => a + b, 0) / accs.length;
      });
      return { count: k + 1, cells };
    });
  }, [included, selected, custom, target]);

  useEffect(() => {
    setSweep(0);
    setPlaying(true);
  }, [result]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setSweep((s) => {
        if (s >= result.history.length - 1) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 650);
    return () => window.clearInterval(id);
  }, [playing, result]);

  useEffect(() => {
    if (result.accuracy >= 0.9 && noise >= 0.15 && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  }, [result, noise, onComplete]);

  useEffect(() => {
    onSummary?.(
      `Memory Lab — ${trainPatterns.length} stored pattern(s), ${Math.round(noise * 100)}% corrupted input → recovered with ${(result.accuracy * 100).toFixed(0)}% accuracy in ${result.sweeps} sweep(s).`,
    );
  }, [trainPatterns.length, noise, result, onSummary]);

  useEffect(() => {
    const canvas = weightCanvasRef.current;
    if (!canvas) return;
    const size = 176;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cell = size / N;
    let maxAbs = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) maxAbs = Math.max(maxAbs, Math.abs(W[i][j]));
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const v = maxAbs === 0 ? 0 : W[i][j] / maxAbs;
        ctx.fillStyle =
          v >= 0
            ? `rgba(34,211,238,${Math.abs(v).toFixed(3)})`
            : `rgba(244,114,182,${Math.abs(v).toFixed(3)})`;
        ctx.fillRect(j * cell, i * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }, [W]);

  const current = result.history[Math.min(sweep, result.history.length - 1)] ?? corrupted;
  const atEnd = sweep >= result.history.length - 1;

  const toggleIncluded = (id: string) => {
    setIncluded((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleCustomCell = (idx: number) => {
    setCustom((prev) => {
      const next = [...prev];
      next[idx] = next[idx] > 0 ? -1 : 1;
      return next;
    });
    setIncluded((prev) => (prev.includes(CUSTOM_ID) ? prev : [...prev, CUSTOM_ID]));
  };

  const interpretation =
    result.accuracy >= 0.95
      ? 'Clean recovery: the corrupted cue fell back into the attractor basin of the stored pattern. This is content-addressable memory — recall by partial cue, not by address.'
      : result.accuracy >= 0.75
        ? 'Partial recovery: the network settled near the target but a few pixels differ. More noise or more stored patterns shrinks each basin — try storing all five patterns at 35% noise.'
        : 'The network settled into a different (spurious) attractor. That is a real Hopfield failure mode, not a bug: beyond capacity, memories interfere and merge. Lower the noise or store fewer patterns and watch it recover.';

  const allIds = [...PRESET_IDS, CUSTOM_ID];

  return (
    <>
    <div className="lab-grid">
      <section className="card controls" aria-label="Memory Lab controls">
        <h3>Patterns to store</h3>
        <div className="pattern-picker">
          {allIds.map((id) => {
            const label = id === CUSTOM_ID ? 'Custom (draw it)' : PRESET_PATTERNS[id].label;
            const pat = patternFor(id, custom);
            return (
              <div key={id} className={`pattern-item${selected === id ? ' selected' : ''}`}>
                <button type="button" className="pattern-select" onClick={() => setSelected(id)} aria-pressed={selected === id}>
                  <MiniGrid pattern={pat} />
                  <span>{label}</span>
                </button>
                <label className="pattern-include">
                  <input type="checkbox" checked={included.includes(id)} onChange={() => toggleIncluded(id)} aria-label={`Store ${label}`} />
                  store
                </label>
              </div>
            );
          })}
        </div>
        <p className="fine-print">
          {included.length} pattern(s) stored. Capacity of a {N}-neuron Hopfield net is roughly {Math.max(1, Math.round(0.14 * N))} —
          expect graceful recovery until you approach it, then interference.
        </p>
        <label className="slider-row">
          <span>Corruption <strong>{Math.round(noise * 100)}% of pixels flipped</strong></span>
          <input type="range" min={0} max={0.45} step={0.01} value={noise} onChange={(e) => setNoise(+e.target.value)} aria-label="Corruption fraction" />
        </label>
        <div className="btn-row">
          <button type="button" className="btn" onClick={() => setRunSeed((s) => s + 1)}>New corruption</button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setSweep(0);
              setPlaying(true);
            }}
          >
            Replay recall
          </button>
        </div>
        <div className="mission-check" aria-live="polite">
          <p className="mission-check-title">Mission 3 progress</p>
          <p>{result.accuracy >= 0.9 && noise >= 0.15 ? '✅' : '⬜'} Recover a pattern from ≥15% corruption at ≥90% accuracy</p>
        </div>
        <p className="fine-print">Select “Custom”, then click pixels in the big grid to draw your own memory before storing it.</p>
      </section>

      <section className="card viz" aria-label="Recall visualisation">
        <div className="stat-row">
          <div className="stat"><span>Accuracy</span><strong>{(result.accuracy * 100).toFixed(0)}%</strong></div>
          <div className="stat"><span>Sweeps</span><strong>{result.sweeps}</strong></div>
          <div className="stat"><span>Energy</span><strong>{result.energies[0]?.toFixed(1)} → {result.energies[result.energies.length - 1]?.toFixed(1)}</strong></div>
        </div>
        <div className="recall-grids">
          <figure>
            <figcaption>Target</figcaption>
            <MiniGrid pattern={target} />
          </figure>
          <figure>
            <figcaption>Corrupted cue</figcaption>
            <MiniGrid pattern={corrupted} />
          </figure>
          <figure>
            <figcaption>
              {selected === CUSTOM_ID
                ? 'Your pattern — click pixels to draw'
                : `Recall — sweep ${sweep}${atEnd ? ' (settled)' : ''}`}
            </figcaption>
            <div className={`big-grid${selected === CUSTOM_ID ? ' editable' : ''}`} role={selected === CUSTOM_ID ? 'group' : undefined} aria-label={selected === CUSTOM_ID ? 'Editable custom pattern grid' : 'Current recalled pattern'}>
              {current.map((v, i) => {
                const shown = selected === CUSTOM_ID ? custom[i] : v;
                const differs = selected !== CUSTOM_ID && atEnd && v !== target[i];
                if (selected === CUSTOM_ID) {
                  return (
                    <button
                      key={i}
                      type="button"
                      className={`${shown > 0 ? 'cell-on' : 'cell-off'}`}
                      onClick={() => toggleCustomCell(i)}
                      aria-label={`Pixel row ${Math.floor(i / GRID) + 1} column ${(i % GRID) + 1}, ${shown > 0 ? 'on' : 'off'}`}
                    />
                  );
                }
                return <span key={i} className={`${shown > 0 ? 'cell-on' : 'cell-off'}${differs ? ' cell-diff' : ''}`} />;
              })}
            </div>
            {selected === CUSTOM_ID && <figcaption className="fine-print">Click pixels to draw — edits update the stored custom pattern live.</figcaption>}
          </figure>
        </div>
        {atEnd && (
          <div className="outcome outcome-info" aria-live="polite">
            <strong>{result.accuracy >= 0.9 ? 'Recovered ✓' : result.converged ? 'Settled (converged)' : 'Stopped at sweep limit'}</strong>
            <p>{interpretation}</p>
          </div>
        )}
      </section>

      <aside className="card explain" aria-label="Energy and weights explanation">
        <h3>Energy landscape</h3>
        <Plot
          height={170}
          xLabel="Sweep"
          yLabel="Energy E"
          ariaLabel={`Energy descending from ${result.energies[0]?.toFixed(1)} to ${result.energies[result.energies.length - 1]?.toFixed(1)} over ${result.sweeps} sweeps.`}
          series={[{ label: 'E = −½ sᵀWs', color: '#a78bfa', data: result.energies }]}
        />
        <h3>Weight matrix W ({N}×{N})</h3>
        <canvas ref={weightCanvasRef} style={{ width: 176, height: 176 }} className="weight-canvas" role="img" aria-label="Heatmap of the synaptic weight matrix, cyan positive, pink negative" />
        <p className="fine-print">Hebbian rule: neurons that fire together wire together — W accumulates p·pᵀ over stored patterns, zero diagonal.</p>
        <div className="btn-row" style={{ marginTop: 10 }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() =>
              downloadText(
                'hopfield-energy.csv',
                toCsv([['sweep', 'energy'], ...result.energies.map((e, i) => [i, e.toFixed(4)])]),
              )
            }
          >
            Download energy CSV
          </button>
        </div>
        <ul className="explain-list">
          <li>Each asynchronous flip can only lower E — the network is a physical descent to an attractor.</li>
          <li>Stored patterns are carved as minima; nearby cues roll into the same minimum.</li>
          <li>Pink-outlined pixels (when settled) show exactly where recall disagrees with the target.</li>
        </ul>
      </aside>
    </div>

    <section className="card" style={{ marginTop: 18 }} aria-label="Capacity experiment">
      <h3>Experiment: how many memories fit?</h3>
      <p className="fine-print" style={{ marginBottom: 12 }}>
        Recall accuracy as patterns are added one at a time (your currently stored set, in order), averaged over
        two corruption seeds. Target is your selected pattern, or the last stored one if it is not stored yet.
        Watch the pink corner grow — that is interference approaching capacity (≈0.14 × {N} ≈ {Math.round(0.14 * N)} patterns here).
      </p>
      {capacitySweep.length === 0 ? (
        <p className="fine-print">Store at least one pattern (tick “store”) to run this experiment.</p>
      ) : (
        <table className="compare">
          <thead>
            <tr>
              <th>Stored patterns</th>
              <th>15% noise</th>
              <th>25% noise</th>
              <th>35% noise</th>
            </tr>
          </thead>
          <tbody>
            {capacitySweep.map((row) => (
              <tr key={row.count}>
                <td>{row.count}</td>
                {row.cells.map((acc, ci) => (
                  <td
                    key={ci}
                    style={{
                      textAlign: 'center',
                      color: '#fff',
                      fontWeight: 700,
                      background:
                        acc >= 0.9
                          ? `rgba(52,211,153,${0.18 + acc * 0.3})`
                          : `rgba(244,114,182,${0.15 + (1 - acc) * 0.35})`,
                    }}
                  >
                    {(acc * 100).toFixed(0)}%
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
    </>
  );
}
