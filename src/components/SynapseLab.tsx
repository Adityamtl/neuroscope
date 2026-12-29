import { useEffect, useMemo, useRef, useState } from 'react';
import Plot from './Plot';
import { simulatePlasticity, PLASTICITY_PRESETS } from '../models/plasticity';
import { downloadText, toCsv } from '../utils/download';

interface Props {
  onComplete: () => void;
  onSummary?: (s: string) => void;
}

export default function SynapseLab({ onComplete, onSummary }: Props) {
  const [frequencyHz, setFrequencyHz] = useState(100);
  const [pulses, setPulses] = useState(100);
  const [receptorAvailability, setReceptorAvailability] = useState(0.85);
  const [stimStrength, setStimStrength] = useState(1.0);
  const [seenLTP, setSeenLTP] = useState(false);
  const [seenLTD, setSeenLTD] = useState(false);
  const completedRef = useRef(false);

  const result = useMemo(
    () => simulatePlasticity({ frequencyHz, pulses, receptorAvailability, stimStrength }),
    [frequencyHz, pulses, receptorAvailability, stimStrength],
  );

  const comparison = useMemo(
    () =>
      Object.values(PLASTICITY_PRESETS).map((p) => ({
        label: p.label,
        result: simulatePlasticity({ frequencyHz: p.frequencyHz, pulses: p.pulses, receptorAvailability, stimStrength }),
      })),
    [receptorAvailability, stimStrength],
  );

  useEffect(() => {
    if (result.outcome.startsWith('LTP')) setSeenLTP(true);
    if (result.outcome.startsWith('LTD')) setSeenLTD(true);
  }, [result]);

  useEffect(() => {
    if (seenLTP && seenLTD && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  }, [seenLTP, seenLTD, onComplete]);

  useEffect(() => {
    onSummary?.(
      `Synapse Lab — ${frequencyHz} Hz × ${pulses} pulses → weight ${result.finalWeight.toFixed(2)}× baseline (${result.outcome}); test response ${result.testResponse.toFixed(2)}.`,
    );
  }, [frequencyHz, pulses, result, onSummary]);

  const receptors = Math.max(1, Math.min(9, Math.round(result.finalWeight * 3)));
  const caPct = Math.min(100, (result.maxCa / 1.5) * 100);
  const pctChange = (result.finalWeight - 1) * 100;

  return (
    <div className="lab-grid">
      <section className="card controls" aria-label="Synapse Lab controls">
        <h3>Stimulation protocol</h3>
        <div className="preset-grid">
          {Object.values(PLASTICITY_PRESETS).map((p) => (
            <button
              key={p.label}
              type="button"
              className="preset-btn"
              onClick={() => {
                setFrequencyHz(p.frequencyHz);
                setPulses(p.pulses);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <label className="slider-row">
          <span>Frequency <strong>{frequencyHz} Hz</strong></span>
          <input type="range" min={0.5} max={100} step={0.5} value={frequencyHz} onChange={(e) => setFrequencyHz(+e.target.value)} aria-label="Stimulation frequency in hertz" />
        </label>
        <label className="slider-row">
          <span>Pulses <strong>{pulses}</strong></span>
          <input type="range" min={10} max={1000} step={10} value={pulses} onChange={(e) => setPulses(+e.target.value)} aria-label="Number of stimulation pulses" />
        </label>
        <label className="slider-row">
          <span>Stimulus strength <strong>{stimStrength.toFixed(2)}×</strong></span>
          <input type="range" min={0.5} max={1.5} step={0.05} value={stimStrength} onChange={(e) => setStimStrength(+e.target.value)} aria-label="Stimulus strength multiplier" />
        </label>
        <label className="slider-row">
          <span>Receptor availability <strong>{receptorAvailability.toFixed(2)}×</strong></span>
          <input type="range" min={0.4} max={1.2} step={0.05} value={receptorAvailability} onChange={(e) => setReceptorAvailability(+e.target.value)} aria-label="Receptor availability multiplier" />
        </label>
        <div className="mission-check" aria-live="polite">
          <p className="mission-check-title">Mission 2 progress</p>
          <p>{seenLTP ? '✅' : '⬜'} Induce LTP-like strengthening (try HFS)</p>
          <p>{seenLTD ? '✅' : '⬜'} Induce LTD-like weakening (try LFS)</p>
        </div>
        <p className="fine-print">
          Receptor availability scales the read-out only — it does not change learning itself. That separation is the
          point: expression vs. induction.
        </p>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() =>
            downloadText(
              `synapse_${frequencyHz}Hz_x${pulses}.csv`,
              toCsv([
                ['pulse', 'ca_proxy_au', 'weight_x_baseline'],
                ...result.trace.map((p) => [p.pulse, p.ca.toFixed(4), p.weight.toFixed(4)]),
              ]),
            )
          }
        >
          Download run CSV
        </button>
      </section>

      <section className="card viz" aria-label="Plasticity plots">
        <div className="stat-row">
          <div className="stat"><span>Final weight</span><strong>{result.finalWeight.toFixed(2)}×</strong></div>
          <div className="stat"><span>Change</span><strong>{pctChange >= 0 ? '+' : ''}{pctChange.toFixed(0)}%</strong></div>
          <div className="stat"><span>Test response</span><strong>{result.testResponse.toFixed(2)}</strong></div>
        </div>

        <svg viewBox="0 0 520 130" className="synapse-svg" role="img" aria-label={`Synapse diagram showing ${receptors} postsynaptic AMPA receptors`}>
          <rect x="30" y="12" width="200" height="46" rx="18" fill="#312e81" stroke="#818cf8" />
          <text x="130" y="40" textAnchor="middle" fill="#e0e7ff" fontSize="14">Presynaptic terminal</text>
          {[80, 115, 150, 185].map((x) => (
            <circle key={x} cx={x} cy={70} r="5" fill="#fbbf24" />
          ))}
          <rect x="262" y="58" width="44" height="10" rx="5" fill="#22d3ee" />
          <text x="284" y="84" textAnchor="middle" fill="#a5f3fc" fontSize="12">synaptic cleft</text>
          <rect x="30" y="96" width="200" height="24" rx="10" fill="#164e63" stroke="#22d3ee" />
          {Array.from({ length: receptors }).map((_, i) => (
            <rect key={i} x={52 + i * 20} y={88} width={10} height={16} rx={3} fill="#22d3ee" />
          ))}
          <text x="332" y="52" fill="#e2e8f0" fontSize="15">AMPA receptors: {receptors}</text>
          <text x="332" y="78" fill="#94a3b8" fontSize="13">weight = {result.finalWeight.toFixed(2)}× baseline</text>
          <text x="332" y="102" fill="#94a3b8" fontSize="13">test pulse = {result.testResponse.toFixed(2)}</text>
        </svg>

        <Plot
          height={210}
          xLabel="Pulse number"
          yLabel="Synaptic weight (× baseline)"
          ariaLabel={`Synaptic weight over ${pulses} pulses, ending at ${result.finalWeight.toFixed(2)} times baseline.`}
          series={[{ label: 'Synaptic weight', color: '#22d3ee', data: result.trace.map((p) => p.weight) }]}
        />
        <Plot
          height={150}
          xLabel="Pulse number"
          yLabel="Ca²⁺ proxy (a.u.)"
          ariaLabel={`Calcium proxy peaking at ${result.maxCa.toFixed(2)} arbitrary units.`}
          series={[{ label: 'Ca²⁺ after each pulse', color: '#fbbf24', data: result.trace.map((p) => p.ca) }]}
        />
        <div className="outcome outcome-info" aria-live="polite">
          <strong>{result.outcome}</strong>
          <p>{result.detail}</p>
        </div>
      </section>

      <aside className="card explain" aria-label="Calcium threshold explanation">
        <h3>The calcium hypothesis</h3>
        <p>
          Brief, large Ca²⁺ rises recruit kinases (→ LTP). Longer, smaller rises recruit phosphatases (→ LTD).
          Frequency is therefore a dial between strengthening and weakening — not just &ldquo;more is stronger&rdquo;.
        </p>
        <div className="ca-meter" aria-hidden="true">
          <div className="ca-zone ca-ltd-zone" />
          <div className="ca-zone ca-ltp-zone" />
          <div className="ca-marker" style={{ left: `${caPct}%` }} />
        </div>
        <div className="ca-labels"><span>no change</span><span>LTD zone</span><span>LTP zone</span></div>
        <p className="fine-print">Peak Ca²⁺ in this run: {result.maxCa.toFixed(2)} a.u. (marker, capped at 1.5). Thresholds θ_LTD = 0.30, θ_LTP = 0.60.</p>
        <h3>Why two read-outs?</h3>
        <ul className="explain-list">
          <li><strong>Weight</strong> — stored strength after induction.</li>
          <li><strong>Test response</strong> — weight × receptor availability: what a recording electrode would see.</li>
          <li>Change receptors and watch expression move while the learning outcome stays put.</li>
        </ul>
        <h3>Experiment: all presets, current settings</h3>
        <table className="compare">
          <thead>
            <tr><th>Protocol</th><th>Final weight</th><th>Outcome</th></tr>
          </thead>
          <tbody>
            {comparison.map((c) => (
              <tr key={c.label}>
                <td>{c.label}</td>
                <td>{c.result.finalWeight.toFixed(2)}×</td>
                <td>{c.result.outcome}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="fine-print" style={{ marginTop: 8 }}>
          Recomputed live at your current stimulus strength and receptor availability — note the receptor slider
          moves test responses but never this table&rsquo;s weights.
        </p>
        <div className="mission-check" aria-live="polite">
          <p className="mission-check-title">Try this</p>
          <p>Same HFS protocol, receptors at 0.4× vs 1.2×: identical Δweight, very different test response.</p>
        </div>
      </aside>
    </div>
  );
}
