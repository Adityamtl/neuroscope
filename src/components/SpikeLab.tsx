import { useEffect, useMemo, useRef, useState } from 'react';
import Plot from './Plot';
import { computeStrengthDuration, simulateHH, summariseHH } from '../models/hodgkinHuxley';
import { downloadText, toCsv } from '../utils/download';

interface Props {
  onComplete: () => void;
  onSummary?: (s: string) => void;
}

const PRESETS = [
  { label: 'Subthreshold', amplitude: 1.5, durationMs: 10, hint: 'Too weak to spike' },
  { label: 'Around threshold', amplitude: 2.5, durationMs: 10, hint: 'Just above rheobase' },
  { label: 'Strong pulse', amplitude: 12, durationMs: 3, hint: 'One clean spike' },
  { label: 'Sustained drive', amplitude: 16, durationMs: 45, hint: 'Repetitive firing' },
];

export default function SpikeLab({ onComplete, onSummary }: Props) {
  const [amplitude, setAmplitude] = useState(10);
  const [durationMs, setDurationMs] = useState(5);
  const [didSub, setDidSub] = useState(false);
  const [didSupra, setDidSupra] = useState(false);
  const completedRef = useRef(false);

  const trace = useMemo(() => simulateHH({ amplitude, durationMs }), [amplitude, durationMs]);
  const summary = useMemo(() => summariseHH(trace), [trace]);
  const totalMs = trace.length ? trace[trace.length - 1].t : 0;
  const strengthDuration = useMemo(() => computeStrengthDuration(), []);

  const peakPoint = useMemo(() => {
    let best = trace[0];
    for (const p of trace) if (p.V > best.V) best = p;
    return best;
  }, [trace]);

  useEffect(() => {
    if (amplitude > 0 && summary.spikes === 0) setDidSub(true);
    if (summary.spikes >= 1) setDidSupra(true);
  }, [summary, amplitude]);

  useEffect(() => {
    if (didSub && didSupra && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  }, [didSub, didSupra, onComplete]);

  useEffect(() => {
    onSummary?.(
      `Spike Lab — current ${amplitude} µA/cm² for ${durationMs} ms → ${summary.spikes} spike(s), peak ${summary.peakV.toFixed(1)} mV (${summary.classification}).`,
    );
  }, [amplitude, durationMs, summary, onSummary]);

  const gates = [
    { label: 'm — Na⁺ activation', value: peakPoint?.m ?? 0, color: '#0e7a67' },
    { label: 'h — Na⁺ inactivation', value: peakPoint?.h ?? 0, color: '#7a5aa6' },
    { label: 'n — K⁺ activation', value: peakPoint?.n ?? 0, color: '#c08a06' },
  ];

  return (
    <div className="lab-grid">
      <section className="card controls" aria-label="Spike Lab controls">
        <h3>Injected current</h3>
        <label className="slider-row">
          <span>
            Amplitude <strong>{amplitude.toFixed(1)} µA/cm²</strong>
          </span>
          <input type="range" min={0} max={30} step={0.5} value={amplitude} onChange={(e) => setAmplitude(+e.target.value)} aria-label="Current amplitude in microamps per square centimetre" />
        </label>
        <label className="slider-row">
          <span>
            Pulse duration <strong>{durationMs.toFixed(1)} ms</strong>
          </span>
          <input type="range" min={0.5} max={50} step={0.5} value={durationMs} onChange={(e) => setDurationMs(+e.target.value)} aria-label="Pulse duration in milliseconds" />
        </label>
        <div className="preset-grid">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="preset-btn"
              onClick={() => {
                setAmplitude(p.amplitude);
                setDurationMs(p.durationMs);
              }}
            >
              {p.label}
              <small>{p.hint}</small>
            </button>
          ))}
        </div>
        <div className="mission-check" aria-live="polite">
          <p className="mission-check-title">Mission 1 progress</p>
          <p>{didSub ? '✅' : '⬜'} See a subthreshold response (no spike)</p>
          <p>{didSupra ? '✅' : '⬜'} Cross threshold and fire a spike</p>
        </div>
        <p className="fine-print">
          Square axon patch, 6.3 °C classic parameters. Drag the duration longer at low amplitude to discover the
          strength–duration trade-off on your own.
        </p>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() =>
            downloadText(
              `spike-trace_${amplitude}uA_${durationMs}ms.csv`,
              toCsv([
                ['t_ms', 'V_mV', 'm', 'h', 'n', 'I_Na_uAcm2', 'I_K_uAcm2', 'I_leak_uAcm2', 'I_inj_uAcm2'],
                ...trace
                  .filter((_, i) => i % 4 === 0)
                  .map((p) => [
                    p.t.toFixed(2), p.V.toFixed(3), p.m.toFixed(4), p.h.toFixed(4), p.n.toFixed(4),
                    p.INa.toFixed(3), p.IK.toFixed(3), p.IL.toFixed(3), p.Iinj.toFixed(2),
                  ]),
              ]),
            )
          }
        >
          Download trace CSV
        </button>
      </section>

      <section className="card viz" aria-label="Membrane potential plot">
        <div className="stat-row">
          <div className="stat"><span>Spikes</span><strong>{summary.spikes}</strong></div>
          <div className="stat"><span>Peak</span><strong>{summary.peakV.toFixed(1)} mV</strong></div>
          <div className="stat"><span>Trough</span><strong>{summary.minV.toFixed(1)} mV</strong></div>
        </div>
        <Plot
          height={280}
          xLabel="Time (ms)"
          yLabel="Voltage (mV)"
          xTicksMax={totalMs}
          yMin={-90}
          yMax={60}
          ariaLabel={`Membrane voltage trace. ${summary.spikes} spikes, peak ${summary.peakV.toFixed(1)} millivolts.`}
          series={[
            { label: 'Membrane voltage V', color: '#0e7a67', data: trace.map((p) => p.V) },
            { label: 'Injected current (scaled)', color: '#d9481f', data: trace.map((p) => p.Iinj * 3 - 75) },
          ]}
        />
        <div className="outcome outcome-info" aria-live="polite">
          <strong>{summary.classification}</strong>
          <p>{summary.detail}</p>
        </div>
      </section>

      <aside className="card explain" aria-label="Ion channel explanation">
        <h3>Gates at the voltage peak</h3>
        {gates.map((g) => (
          <div key={g.label} className="gate-row">
            <span>{g.label}</span>
            <div className="gate-bar"><div style={{ width: `${Math.round(g.value * 100)}%`, background: g.color }} /></div>
            <span>{g.value.toFixed(2)}</span>
          </div>
        ))}
        <h3>Reading the trace</h3>
        <ul className="explain-list">
          <li><strong>Rest (−65 mV)</strong> — leak and K⁺ currents balance.</li>
          <li><strong>Upstroke</strong> — m gates open fast, Na⁺ floods in.</li>
          <li><strong>Fall</strong> — h gates close (inactivation) while n gates open K⁺ efflux.</li>
          <li><strong>Undershoot</strong> — extra K⁺ current briefly hyperpolarises the cell: the refractory period.</li>
        </ul>
        <p className="fine-print">
          Threshold is not a magic voltage — it is where regenerative Na⁺ current first beats K⁺ + leak. That is why a
          brief strong pulse and a long weak pulse can both fail or succeed differently.
        </p>
        <h3>Experiment: strength–duration curve</h3>
        <Plot
          height={180}
          xLabel="Pulse duration (ms)"
          yLabel="Threshold (µA/cm²)"
          xTickLabels={strengthDuration.map((p) => String(p.durationMs))}
          ariaLabel="Strength duration curve: threshold current falls as pulse duration increases, approaching a rheobase near 2.2 microamps per square centimetre."
          series={[
            { label: 'Minimum spiking amplitude', color: '#0e7a67', data: strengthDuration.map((p) => p.thresholdAmplitude) },
            { label: `Your amplitude (${amplitude.toFixed(1)})`, color: '#d9481f', data: strengthDuration.map(() => amplitude) },
          ]}
        />
        <p className="fine-print">
          Each point is computed live: the smallest amplitude (0.1 µA/cm² steps) that spikes at that duration.
          Short pulses waste charge while the membrane charges up, so they need more current; long pulses approach
          the rheobase (≈{strengthDuration[strengthDuration.length - 1]?.thresholdAmplitude.toFixed(1)} µA/cm² here).
          Points are sampled durations, spaced evenly for readability. Wherever your vermilion line sits above the teal
          curve, you spike.
        </p>
      </aside>
    </div>
  );
}
