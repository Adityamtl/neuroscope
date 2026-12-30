// Forgetting & Replay capstone experiment.
//
// Question: in a network that learns memories one after another with bounded
// (saturating) Hebbian weights, does replaying older memories protect them
// from being overwritten by newer learning — and at what cost to the new memory?
//
// This is the stability–plasticity problem behind catastrophic forgetting in
// connectionist networks (McClelland, McNaughton & O'Reilly, 1995; French, 1999)
// and the motivation for complementary learning systems and sleep replay
// (Rasch & Born, 2013). The mechanism here is deliberately simplified:
// additive Hebbian updates clipped to ±weightBound, so later patterns can
// saturate and overwrite the synapses earlier patterns depended on.

import { N, mulberry32, recall, type Pattern } from './hopfield';

export interface ReplayParams {
  patternCount: number; // memories learned sequentially (default 5)
  weightBound: number; // saturation bound ±Wmax (default 0.12)
  epochsNew: number; // learning passes per new pattern (default 8)
  noise: number; // fraction of pixels flipped in test cues (default 0.2)
}

export const DEFAULT_REPLAY_PARAMS: ReplayParams = {
  patternCount: 5,
  weightBound: 0.12,
  epochsNew: 8,
  noise: 0.2,
};

/** Replay effort levels swept by the experiment: extra passes over all older patterns after each new one. */
export const REPLAY_EFFORTS = [0, 1, 2, 3, 4, 6] as const;

/**
 * Order in which replay updates are delivered. Both schedules use the exact
 * same number of synaptic updates — only their ordering differs, so any
 * retention difference is caused by order alone (cf. STDP in Lab 5).
 * - blocked: learn the new pattern fully, then replay all older patterns.
 * - interleaved: spread the replay updates evenly between passes of the new
 *   pattern, so old and new are rehearsed alternately during learning.
 */
export type ReplaySchedule = 'blocked' | 'interleaved';

export const REPLAY_SCHEDULES: { id: ReplaySchedule; label: string; detail: string }[] = [
  { id: 'blocked', label: 'Blocked replay', detail: 'new pattern first, then replay old ones' },
  { id: 'interleaved', label: 'Interleaved replay', detail: 'old-pattern updates spread between new-pattern passes' },
];

export interface ReplayPoint {
  replayEpochs: number;
  oldMean: number; // mean recall accuracy of all but the newest pattern (0..1)
  oldSem: number;
  newMean: number; // recall accuracy of the newest pattern (0..1)
  newSem: number;
}

function learnPattern(W: number[][], p: Pattern, weightBound: number): void {
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      if (i === j) continue;
      let v = W[i][j] + (p[i] * p[j]) / N;
      if (v > weightBound) v = weightBound;
      else if (v < -weightBound) v = -weightBound;
      W[i][j] = v;
    }
  }
}

function randomPatterns(rng: () => number, count: number): Pattern[] {
  return Array.from({ length: count }, () =>
    Array.from({ length: N }, () => (rng() < 0.5 ? 1 : -1)),
  );
}

export interface OnceResult {
  oldAccuracies: number[];
  newestAccuracy: number;
  /** Number of pattern-learning updates applied (identical across schedules). */
  updates: number;
}

export function runOnce(seed: number, replayEpochs: number, params: ReplayParams, schedule: ReplaySchedule = 'blocked'): OnceResult {
  const rng = mulberry32(seed);
  const patterns = randomPatterns(rng, params.patternCount);
  const W: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  let updates = 0;

  for (let p = 0; p < params.patternCount; p++) {
    if (schedule === 'blocked' || p === 0) {
      for (let e = 0; e < params.epochsNew; e++) {
        learnPattern(W, patterns[p], params.weightBound);
        updates++;
      }
      if (p > 0) {
        for (let e = 0; e < replayEpochs; e++) {
          for (let q = 0; q < p; q++) {
            learnPattern(W, patterns[q], params.weightBound);
            updates++;
          }
        }
      }
    } else {
      // Interleaved: same total replay updates (replayEpochs × p older-pattern
      // updates), distributed as evenly as possible between new-pattern passes.
      const totalReplayUnits = replayEpochs * p;
      let replayDone = 0;
      for (let e = 0; e < params.epochsNew; e++) {
        learnPattern(W, patterns[p], params.weightBound);
        updates++;
        const target = Math.floor(((e + 1) * totalReplayUnits) / params.epochsNew);
        while (replayDone < target) {
          learnPattern(W, patterns[replayDone % p], params.weightBound);
          updates++;
          replayDone++;
        }
      }
    }
  }

  const accs = patterns.map((target, idx) => {
    const cue = target.map((v) => (rng() < params.noise ? -v : v));
    return recall(W, cue, target, seed * 1000 + idx * 77 + replayEpochs).accuracy;
  });

  return {
    oldAccuracies: accs.slice(0, -1),
    newestAccuracy: accs[accs.length - 1],
    updates,
  };
}

function mean(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function sem(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  const variance = values.reduce((a, b) => a + (b - m) * (b - m), 0) / (values.length - 1);
  return Math.sqrt(variance / values.length);
}

/**
 * Sweep replay effort across seeds. Patterns share the same seed sequence for
 * every effort level (paired comparison), so differences are due to replay only.
 */
export function runReplayExperiment(
  params: ReplayParams,
  seeds: number[] = Array.from({ length: 12 }, (_, i) => (i + 1) * 7919),
  schedule: ReplaySchedule = 'blocked',
  efforts: readonly number[] = REPLAY_EFFORTS,
): ReplayPoint[] {
  return efforts.map((replayEpochs) => {
    const oldAll: number[] = [];
    const newAll: number[] = [];
    for (const seed of seeds) {
      const r = runOnce(seed, replayEpochs, params, schedule);
      oldAll.push(...r.oldAccuracies);
      newAll.push(r.newestAccuracy);
    }
    return {
      replayEpochs,
      oldMean: mean(oldAll),
      oldSem: sem(oldAll),
      newMean: mean(newAll),
      newSem: sem(newAll),
    };
  });
}

/** Run the full sweep under both schedules (paired seeds, matched update budget). */
export function runScheduleComparison(
  params: ReplayParams,
  seeds: number[] = Array.from({ length: 12 }, (_, i) => (i + 1) * 7919),
): Record<ReplaySchedule, ReplayPoint[]> {
  return {
    blocked: runReplayExperiment(params, seeds, 'blocked'),
    interleaved: runReplayExperiment(params, seeds, 'interleaved'),
  };
}

/** The effort that maximises the worse of (old, new) retention — the trade-off sweet spot. */
export function sweetSpot(points: ReplayPoint[]): ReplayPoint {
  let best = points[0];
  let bestScore = -Infinity;
  for (const p of points) {
    const score = Math.min(p.oldMean, p.newMean);
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}
