import { computeStrengthDuration, simulateHH, summariseHH } from '../src/models/hodgkinHuxley';
import { simulatePlasticity } from '../src/models/plasticity';
import { PRESET_PATTERNS, corrupt, recall, rowsToPattern, trainHopfield } from '../src/models/hopfield';
import { DEFAULT_REPLAY_PARAMS, runOnce, runReplayExperiment, runScheduleComparison, sweetSpot } from '../src/models/replay';
import { runSchedule, windowDelta } from '../src/models/stdp';

let failures = 0;
function check(name: string, ok: boolean, detail: string) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`);
  if (!ok) failures++;
}

// --- Hodgkin-Huxley ---
const sub = summariseHH(simulateHH({ amplitude: 1.5, durationMs: 10 }));
check('HH subthreshold (1.5 uA, 10 ms) does not spike', sub.spikes === 0, `spikes=${sub.spikes} peak=${sub.peakV.toFixed(1)} mV`);
const thr = summariseHH(simulateHH({ amplitude: 2.5, durationMs: 10 }));
check('HH just above rheobase (2.5 uA, 10 ms) spikes', thr.spikes >= 1, `spikes=${thr.spikes} peak=${thr.peakV.toFixed(1)} mV`);
const strong = summariseHH(simulateHH({ amplitude: 12, durationMs: 3 }));
check('HH strong short pulse (12 uA, 3 ms) spikes once+', strong.spikes >= 1 && strong.peakV > 10, `spikes=${strong.spikes} peak=${strong.peakV.toFixed(1)} mV`);
const sustained = summariseHH(simulateHH({ amplitude: 16, durationMs: 45 }));
check('HH sustained drive (16 uA, 45 ms) fires repetitively', sustained.spikes >= 2, `spikes=${sustained.spikes} peak=${sustained.peakV.toFixed(1)} mV`);
const dflt = summariseHH(simulateHH({ amplitude: 10, durationMs: 5 }));
check('HH default (10 uA, 5 ms) spikes', dflt.spikes >= 1, `spikes=${dflt.spikes} peak=${dflt.peakV.toFixed(1)} mV min=${dflt.minV.toFixed(1)} mV`);
const sd = computeStrengthDuration();
const sdAt = (d: number) => sd.find((p) => p.durationMs === d)?.thresholdAmplitude ?? -1;
check('Strength-duration: 0.5 ms threshold exceeds 10 ms threshold', sdAt(0.5) > sdAt(10), `0.5ms=${sdAt(0.5)} uA vs 10ms=${sdAt(10)} uA`);
check('Rheobase (50 ms threshold) near 2-3.5 uA/cm2', sdAt(50) >= 2 && sdAt(50) <= 3.5, `50ms=${sdAt(50)} uA`);

// --- Plasticity ---
const hfs = simulatePlasticity({ frequencyHz: 100, pulses: 100, receptorAvailability: 1, stimStrength: 1 });
check('HFS 100 Hz x100 strengthens', hfs.finalWeight > 1.5, `w=${hfs.finalWeight.toFixed(2)} outcome=${hfs.outcome}`);
const lfs = simulatePlasticity({ frequencyHz: 1, pulses: 900, receptorAvailability: 1, stimStrength: 1 });
check('LFS 1 Hz x900 weakens', lfs.finalWeight < 0.8, `w=${lfs.finalWeight.toFixed(2)} outcome=${lfs.outcome}`);
const lowRec = simulatePlasticity({ frequencyHz: 100, pulses: 100, receptorAvailability: 0.4, stimStrength: 1 });
check('Receptor availability scales expression only, not weight', Math.abs(lowRec.finalWeight - hfs.finalWeight) < 1e-9 && lowRec.testResponse < hfs.testResponse, `w same=${lowRec.finalWeight.toFixed(2)}, test ${lowRec.testResponse.toFixed(2)} vs ${hfs.testResponse.toFixed(2)}`);

// --- Hopfield ---
const presets = Object.entries(PRESET_PATTERNS).map(([id, p]) => ({ id, pat: rowsToPattern(p.rows) }));
const W = trainHopfield(presets.map((p) => p.pat));
for (const { id, pat } of presets) {
  const cue = corrupt(pat, 0.25, 1234);
  const r = recall(W, cue, pat, 99);
  let mono = true;
  for (let i = 1; i < r.energies.length; i++) if (r.energies[i] > r.energies[i - 1] + 1e-9) mono = false;
  check(`Hopfield recall '${id}' from 25% noise`, r.accuracy >= 0.9, `acc=${(r.accuracy * 100).toFixed(0)}% sweeps=${r.sweeps} converged=${r.converged}`);
  check(`Hopfield energy non-increasing for '${id}'`, mono, `E ${r.energies[0].toFixed(2)} -> ${r.energies[r.energies.length - 1].toFixed(2)}`);
}

// --- Replay experiment (Lab 4) ---
const replayPts = runReplayExperiment(DEFAULT_REPLAY_PARAMS);
const rp = (e: number) => replayPts.find((p) => p.replayEpochs === e)!;
const sweet = sweetSpot(replayPts);
check(
  'Replay protects old memories (replay=2 old >> replay=0 old)',
  rp(2).oldMean > rp(0).oldMean + 0.12,
  `old ${Math.round(rp(0).oldMean * 100)}% -> ${Math.round(rp(2).oldMean * 100)}%`,
);
check(
  'Moderate replay keeps newest memory intact (replay=2 new >= 95%)',
  rp(2).newMean >= 0.95,
  `newest at replay=2: ${Math.round(rp(2).newMean * 100)}%`,
);
check(
  'Heavy replay trades off newest memory (replay=6 new < replay=2 new - 10pts)',
  rp(6).newMean < rp(2).newMean - 0.1,
  `newest ${Math.round(rp(2).newMean * 100)}% -> ${Math.round(rp(6).newMean * 100)}% while old rises to ${Math.round(rp(6).oldMean * 100)}%`,
);
check(
  'Sweet spot retains both old and new >= 90%',
  Math.min(sweet.oldMean, sweet.newMean) >= 0.9,
  `replay=${sweet.replayEpochs} old=${Math.round(sweet.oldMean * 100)}% new=${Math.round(sweet.newMean * 100)}%`,
);

// --- Replay schedules: blocked vs interleaved (Lab 4 extension) ---
// Both schedules must apply the identical number of synaptic updates; only
// delivery order differs. Measured effect at defaults is small (<=0.8 pts on
// old retention through the sweet spot, identical sweet spot) — the checks
// pin that honest result rather than an assumed interleaving benefit.
const parityOk = [0, 2, 6].every((R) =>
  [7919, 15838].every(
    (seed) =>
      runOnce(seed, R, DEFAULT_REPLAY_PARAMS, 'blocked').updates ===
      runOnce(seed, R, DEFAULT_REPLAY_PARAMS, 'interleaved').updates,
  ),
);
const parityAlt =
  runOnce(42, 3, { patternCount: 4, weightBound: 0.2, epochsNew: 6, noise: 0.2 }, 'blocked').updates ===
  runOnce(42, 3, { patternCount: 4, weightBound: 0.2, epochsNew: 6, noise: 0.2 }, 'interleaved').updates;
check(
  'Blocked vs interleaved: identical update budgets',
  parityOk && parityAlt,
  `R=6 updates=${runOnce(7919, 6, DEFAULT_REPLAY_PARAMS, 'blocked').updates} both schedules (default + alt params)`,
);
const schedCmp = runScheduleComparison(DEFAULT_REPLAY_PARAMS);
const sww = (e: number) => ({
  b: schedCmp.blocked.find((p) => p.replayEpochs === e)!,
  i: schedCmp.interleaved.find((p) => p.replayEpochs === e)!,
});
const maxAbsDeltaOld = Math.max(...[0, 1, 2, 3, 4, 6].map((e) => Math.abs(sww(e).i.oldMean - sww(e).b.oldMean)));
check(
  'Interleaving effect is small at defaults (honest near-null result)',
  maxAbsDeltaOld <= 0.02 &&
    sweetSpot(schedCmp.blocked).replayEpochs === sweetSpot(schedCmp.interleaved).replayEpochs &&
    Math.abs(sww(0).i.oldMean - sww(0).b.oldMean) < 1e-9,
  `max|dOld|=${(maxAbsDeltaOld * 100).toFixed(1)}pts sweet R=${sweetSpot(schedCmp.blocked).replayEpochs} both, dNew@R6=${(((sww(6).i.newMean - sww(6).b.newMean) * 100).toFixed(1))}pts`,
);

// --- Replay robustness across weight bounds (Lab 4 extension) ---
// The trade-off shape (forgetting at R=0, interior sweet spot, rescue by
// replay) must persist when the saturation bound changes; only magnitudes move.
for (const wb of [0.08, 0.12, 0.2]) {
  const pts = runReplayExperiment({ ...DEFAULT_REPLAY_PARAMS, weightBound: wb }, Array.from({ length: 8 }, (_, i) => (i + 1) * 7919));
  const sw = sweetSpot(pts);
  const r0 = pts.find((p) => p.replayEpochs === 0)!;
  const r6 = pts.find((p) => p.replayEpochs === 6)!;
  check(
    `Trade-off persists at weight bound ±${wb}`,
    sw.oldMean > r0.oldMean + 0.1 &&
      Math.min(sw.oldMean, sw.newMean) > Math.min(r0.oldMean, r0.newMean) + 0.1 &&
      r6.oldMean > r0.oldMean,
    `R0 old=${Math.round(r0.oldMean * 100)}% sweet R=${sw.replayEpochs} old=${Math.round(sw.oldMean * 100)}% new=${Math.round(sw.newMean * 100)}% R6 old=${Math.round(r6.oldMean * 100)}%`,
  );
}

// --- STDP timing window (Lab 5) ---
check(
  'STDP window decays with |dt| and flips sign at zero',
  windowDelta(5) > windowDelta(15) && windowDelta(15) > 0 && windowDelta(-10) < 0,
  `+5ms=${windowDelta(5).toFixed(2)}% +15ms=${windowDelta(15).toFixed(2)}% -10ms=${windowDelta(-10).toFixed(2)}%`,
);
check(
  'Causal schedule (pre->post, 10 ms, x60) potentiates',
  runSchedule('causal', 10, 60) > 1.25,
  `w=${runSchedule('causal', 10, 60).toFixed(2)}`,
);
check(
  'Anti-causal schedule (post->pre, 10 ms, x60) depresses',
  runSchedule('anti', 10, 60) < 0.75,
  `w=${runSchedule('anti', 10, 60).toFixed(2)}`,
);
check(
  'Alternating and jittered schedules stay near baseline',
  Math.abs(runSchedule('alternating', 10, 60) - 1) < 0.1 && Math.abs(runSchedule('jittered', 10, 60) - 1) < 0.1,
  `alternating=${runSchedule('alternating', 10, 60).toFixed(2)} jittered=${runSchedule('jittered', 10, 60).toFixed(2)}`,
);

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
