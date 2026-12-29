// Phenomenological synaptic-plasticity teaching model.
// NOT a biophysical simulation: a calcium-threshold rule in the spirit of
// BCM / calcium-control theories (Artola, Brocher & Singer 1990; Shouval et al. 2002).
// Each stimulation pulse adds a Ca²⁺ transient that decays between pulses.
// High accumulated Ca²⁺ → kinase pathway → LTP-like strengthening.
// Moderate Ca²⁺ → phosphatase pathway → LTD-like weakening.

export interface PlasticityParams {
  frequencyHz: number;
  pulses: number;
  receptorAvailability: number; // scales the test-pulse response (×)
  stimStrength: number; // scales Ca²⁺ influx per pulse (×)
}

export interface PlasticityPoint {
  pulse: number;
  ca: number; // normalised intracellular Ca²⁺ proxy
  weight: number; // synaptic strength, baseline = 1.0
}

export interface PlasticityResult {
  trace: PlasticityPoint[];
  baseline: number;
  finalWeight: number;
  testResponse: number; // finalWeight × receptorAvailability
  outcome: string;
  detail: string;
  maxCa: number;
}

const THETA_LTD = 0.3;
const THETA_LTP = 0.6;
const TAU_CA_MS = 80;
const W_MIN = 0.15;
const W_MAX = 3.0;

export function simulatePlasticity(p: PlasticityParams): PlasticityResult {
  const baseline = 1.0;
  let w = baseline;
  let ca = 0.05;
  const dtMs = 1000 / Math.max(p.frequencyHz, 0.01);
  const decay = Math.exp(-dtMs / TAU_CA_MS);
  const influx = 0.35 * p.stimStrength;

  const trace: PlasticityPoint[] = [{ pulse: 0, ca, weight: w }];
  let maxCa = ca;

  for (let i = 1; i <= p.pulses; i++) {
    ca = ca * decay + influx;
    maxCa = Math.max(maxCa, ca);
    if (ca > THETA_LTP) {
      // Kinase-dominated regime: strengthen, saturating near W_MAX.
      w += 0.02 * (ca - THETA_LTP) * (W_MAX - w);
    } else if (ca > THETA_LTD) {
      // Phosphatase-dominated regime: weaken, bounded below by W_MIN.
      w -= 0.02 * (ca - THETA_LTD) * (w - W_MIN);
    }
    w = Math.min(W_MAX, Math.max(W_MIN, w));
    trace.push({ pulse: i, ca, weight: w });
  }

  const testResponse = w * p.receptorAvailability;
  let outcome: string;
  let detail: string;
  const ratio = w / baseline;
  if (ratio > 1.2) {
    outcome = 'LTP-like strengthening';
    detail =
      'Rapid pulses arrived before Ca²⁺ could clear, so Ca²⁺ accumulated past the LTP threshold (θ_LTP). In biology this favours CaMKII-driven AMPA-receptor insertion — the synapse became stronger, so the same test pulse now produces a bigger response.';
  } else if (ratio < 0.8) {
    outcome = 'LTD-like weakening';
    detail =
      'Slow pulses produced only moderate Ca²⁺ transients — enough to engage phosphatases (calcineurin/PP1) but not the LTP kinase pathway. In biology AMPA receptors are removed and the synapse weakens.';
  } else if (ratio > 1.05) {
    outcome = 'Weak strengthening';
    detail =
      'Ca²⁺ hovered near the LTP threshold. Small changes in frequency, pulse count or stimulus strength would tip this protocol either way — a nice demonstration that plasticity is graded, not binary.';
  } else if (ratio < 0.95) {
    outcome = 'Weak weakening';
    detail =
      'Ca²⁺ sat mostly in the moderate band between the LTD and LTP thresholds, giving a small net weakening.';
  } else {
    outcome = 'Little net change';
    detail =
      'Ca²⁺ stayed below the LTD threshold or the opposing effects cancelled. Try the HFS (100 Hz) or LFS (1 Hz) presets to leave this zone.';
  }

  return { trace, baseline, finalWeight: w, testResponse, outcome, detail, maxCa };
}

export const PLASTICITY_PRESETS = {
  hfs: { label: 'HFS · 100 Hz × 100 pulses', frequencyHz: 100, pulses: 100 },
  lfs: { label: 'LFS · 1 Hz × 900 pulses', frequencyHz: 1, pulses: 900 },
  theta: { label: 'Burst-like · 20 Hz × 200 pulses', frequencyHz: 20, pulses: 200 },
  weak: { label: 'Weak · 2 Hz × 50 pulses', frequencyHz: 2, pulses: 50 },
} as const;
