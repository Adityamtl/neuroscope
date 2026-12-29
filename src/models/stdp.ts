// Spike-timing-dependent plasticity (STDP), pair-based textbook form.
// Δt = t_post − t_pre (ms). Pre-before-post (Δt > 0) potentiates;
// post-before-pre (Δt < 0) depresses. Exponential windows follow the classic
// hippocampal-culture measurements (Bi & Poo, 1998; Markram et al., 1997):
//   Δw =  A+ · exp(−Δt/τ+)   for Δt > 0
//   Δw = −A− · exp(Δt/τ−)    for Δt < 0
// with Δw expressed in percent of baseline weight per pairing.
// Repeated pairings accumulate with soft saturation toward [W_MIN, W_MAX].

import { mulberry32 } from './hopfield';

export const A_PLUS = 1.0; // % per pairing at Δt → 0+
export const A_MINUS = 1.05; // % per pairing at Δt → 0− (slight LTD dominance)
export const TAU_PLUS_MS = 20;
export const TAU_MINUS_MS = 20;
export const W0 = 1.0;
export const W_MIN = 0.2;
export const W_MAX = 2.0;

/** Weight change (%) from a single pre/post pairing separated by dtMs. */
export function windowDelta(dtMs: number): number {
  if (dtMs > 0) return A_PLUS * Math.exp(-dtMs / TAU_PLUS_MS);
  if (dtMs < 0) return -A_MINUS * Math.exp(dtMs / TAU_MINUS_MS);
  return 0;
}

export interface WindowPoint {
  dtMs: number;
  deltaPct: number;
}

export function computeWindow(dtMin = -25, dtMax = 25, step = 1): WindowPoint[] {
  const out: WindowPoint[] = [];
  for (let dt = dtMin; dt <= dtMax + 1e-9; dt += step) {
    out.push({ dtMs: Math.round(dt * 10) / 10, deltaPct: windowDelta(dt) });
  }
  return out;
}

/** Apply `pairs` pairings, each with its own Δt (ms), with soft saturation. */
export function accumulateWeight(dts: number[]): number {
  let w = W0;
  for (const dt of dts) {
    const dw = windowDelta(dt) / 100; // fraction of baseline
    if (dw > 0) w += dw * ((W_MAX - w) / (W_MAX - W0));
    else if (dw < 0) w += dw * ((w - W_MIN) / (W0 - W_MIN));
    w = Math.min(W_MAX, Math.max(W_MIN, w));
  }
  return w;
}

export type ScheduleId = 'causal' | 'anti' | 'alternating' | 'jittered';

export const SCHEDULES: { id: ScheduleId; label: string; detail: string }[] = [
  { id: 'causal', label: 'Causal pairs', detail: 'pre → post every time (+|Δt|)' },
  { id: 'anti', label: 'Anti-causal pairs', detail: 'post → pre every time (−|Δt|)' },
  { id: 'alternating', label: 'Alternating order', detail: '+|Δt|, −|Δt|, +|Δt|, …' },
  { id: 'jittered', label: 'Jittered timing', detail: 'Δt uniform in [−|Δt|, +|Δt|] each pair' },
];

/** Final weight after `pairs` pairings under one schedule at timing magnitude |Δt| (ms). */
export function runSchedule(schedule: ScheduleId, absDtMs: number, pairs: number, seed = 42): number {
  const rng = mulberry32(seed);
  const dts: number[] = [];
  for (let i = 0; i < pairs; i++) {
    switch (schedule) {
      case 'causal':
        dts.push(absDtMs);
        break;
      case 'anti':
        dts.push(-absDtMs);
        break;
      case 'alternating':
        dts.push(i % 2 === 0 ? absDtMs : -absDtMs);
        break;
      case 'jittered':
        dts.push((rng() * 2 - 1) * absDtMs);
        break;
    }
  }
  return accumulateWeight(dts);
}

export function outcomeFor(weight: number): { title: string; detail: string } {
  if (weight > 1.15) {
    return {
      title: 'Timing-induced potentiation',
      detail:
        'Pre-before-post pairings repeatedly caught the postsynaptic cell just after the presynaptic spike — the causal order. Ca²⁺ influx through NMDA receptors coincides with depolarisation, and the synapse strengthened pair after pair until saturation slowed it.',
    };
  }
  if (weight < 0.85) {
    return {
      title: 'Timing-induced depression',
      detail:
        'Post-before-pre pairings tell the synapse it fired too late to have caused the spike. Repeated anti-causal pairings engage phosphatase-dominated weakening, pulling the weight down toward its floor.',
    };
  }
  return {
    title: 'Little net change',
    detail:
      'Timing offsets are too wide for the STDP window, or potentiating and depressing pairings cancelled. Move the post spike closer to the pre spike (small |Δt|) — timing, not just repetition, decides whether learning happens at all.',
  };
}
