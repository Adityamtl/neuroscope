// Hodgkin–Huxley model (Hodgkin & Huxley, 1952), modernised educational form.
// Membrane potential V is in mV (rest ≈ −65 mV). Currents in µA/cm².
// C dV/dt = I_inj − I_Na − I_K − I_leak

export interface HHParams {
  amplitude: number; // µA/cm²
  durationMs: number; // pulse duration
  startMs?: number;
  totalMs?: number;
}

export interface HHPoint {
  t: number;
  V: number;
  m: number;
  h: number;
  n: number;
  INa: number;
  IK: number;
  IL: number;
  Iinj: number;
}

const Cm = 1.0;
const gNa = 120;
const gK = 36;
const gL = 0.3;
const ENa = 50;
const EK = -77;
const EL = -54.387; // chosen so rest sits near −65 mV with the gates below

function alphaM(v: number): number {
  const x = v + 40;
  if (Math.abs(x) < 1e-7) return 1.0;
  return (0.1 * x) / (1 - Math.exp(-x / 10));
}
function betaM(v: number): number {
  return 4 * Math.exp(-(v + 65) / 18);
}
function alphaH(v: number): number {
  return 0.07 * Math.exp(-(v + 65) / 20);
}
function betaH(v: number): number {
  return 1 / (1 + Math.exp(-(v + 35) / 10));
}
function alphaN(v: number): number {
  const x = v + 55;
  if (Math.abs(x) < 1e-7) return 0.1;
  return (0.01 * x) / (1 - Math.exp(-x / 10));
}
function betaN(v: number): number {
  return 0.125 * Math.exp(-(v + 65) / 80);
}

function steadyGate(alpha: number, beta: number): number {
  return alpha / (alpha + beta);
}

export function simulateHH(params: HHParams): HHPoint[] {
  const start = params.startMs ?? 5;
  const total = params.totalMs ?? Math.min(120, Math.max(60, start + params.durationMs + 25));
  const dt = 0.025;
  const steps = Math.ceil(total / dt);

  let V = -65;
  let m = steadyGate(alphaM(V), betaM(V));
  let h = steadyGate(alphaH(V), betaH(V));
  let n = steadyGate(alphaN(V), betaN(V));

  const out: HHPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const Iinj = t >= start && t <= start + params.durationMs ? params.amplitude : 0;
    const INa = gNa * m * m * m * h * (V - ENa);
    const IK = gK * n * n * n * n * (V - EK);
    const IL = gL * (V - EL);

    out.push({ t, V, m, h, n, INa, IK, IL, Iinj });

    const am = alphaM(V), bm = betaM(V);
    const ah = alphaH(V), bh = betaH(V);
    const an = alphaN(V), bn = betaN(V);
    m += dt * (am * (1 - m) - bm * m);
    h += dt * (ah * (1 - h) - bh * h);
    n += dt * (an * (1 - n) - bn * n);
    V += (dt * (Iinj - INa - IK - IL)) / Cm;
  }
  return out;
}

export interface HHSummary {
  spikes: number;
  peakV: number;
  minV: number;
  classification: string;
  detail: string;
}

export function summariseHH(trace: HHPoint[]): HHSummary {
  let spikes = 0;
  let peakV = -Infinity;
  let minV = Infinity;
  for (let i = 0; i < trace.length; i++) {
    peakV = Math.max(peakV, trace[i].V);
    minV = Math.min(minV, trace[i].V);
    if (i > 0 && trace[i - 1].V < 0 && trace[i].V >= 0) spikes++;
  }
  let classification: string;
  let detail: string;
  if (spikes === 0) {
    classification = 'Subthreshold — no spike';
    detail =
      'Depolarisation decayed back to rest. Na⁺ activation did not recruit enough channels to overcome K⁺ and leak currents — the all-or-none threshold was not reached.';
  } else if (spikes === 1) {
    classification = 'Single action potential';
    detail =
      'Threshold was crossed: fast Na⁺ influx drove the upstroke, then Na⁺ inactivation (h) and delayed K⁺ efflux (n) repolarised the membrane, with a brief after-hyperpolarisation — the refractory signature.';
  } else {
    classification = `Repetitive firing (${spikes} spikes)`;
    detail =
      'Sustained suprathreshold current kept re-crossing threshold after each refractory period. Spike count (not amplitude) is how neurons encode stronger drive — rate coding.';
  }
  return { spikes, peakV, minV, classification, detail };
}

export interface StrengthDurationPoint {
  durationMs: number;
  thresholdAmplitude: number; // minimum amplitude (0.1 µA/cm² steps) that spikes; 30 if none found
}

/** Smallest amplitude (scanning 0.5 → 30 µA/cm² in 0.1 steps) that elicits a spike for this duration. */
export function thresholdAmplitude(durationMs: number): number {
  for (let a = 0.5; a <= 30.001; a += 0.1) {
    const amp = Math.round(a * 10) / 10;
    if (summariseHH(simulateHH({ amplitude: amp, durationMs })).spikes >= 1) return amp;
  }
  return 30;
}

export function computeStrengthDuration(
  durations: number[] = [0.5, 1, 2, 3, 5, 10, 25, 50],
): StrengthDurationPoint[] {
  return durations.map((durationMs) => ({ durationMs, thresholdAmplitude: thresholdAmplitude(durationMs) }));
}
