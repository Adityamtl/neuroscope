// Hopfield associative-memory network (Hopfield, 1982).
// Hebbian storage: W = (1/N) Σ p pᵀ with zero diagonal.
// Asynchronous updates descend the energy E = −½ sᵀWs until a fixed point.

export const GRID = 8;
export const N = GRID * GRID;

export type Pattern = number[]; // length N, entries ±1

export const PRESET_PATTERNS: Record<string, { label: string; rows: string[] }> = {
  A: {
    label: 'Letter A',
    rows: [
      '00111100',
      '01100110',
      '11000011',
      '11111111',
      '11000011',
      '11000011',
      '11000011',
      '00000000',
    ],
  },
  B: {
    label: 'Letter B',
    rows: [
      '11111110',
      '10000001',
      '10000001',
      '11111110',
      '10000001',
      '10000001',
      '11111110',
      '00000000',
    ],
  },
  C: {
    label: 'Letter C',
    rows: [
      '01111110',
      '11000011',
      '10000000',
      '10000000',
      '10000000',
      '11000011',
      '01111110',
      '00000000',
    ],
  },
  heart: {
    label: 'Heart',
    rows: [
      '11000011',
      '11111111',
      '11111111',
      '01111110',
      '00111100',
      '00011000',
      '00000000',
      '00000000',
    ],
  },
};

export function rowsToPattern(rows: string[]): Pattern {
  const out: Pattern = [];
  for (const row of rows) for (const ch of row) out.push(ch === '1' ? 1 : -1);
  return out;
}

export function trainHopfield(patterns: Pattern[]): number[][] {
  const W: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  for (const p of patterns) {
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        if (i !== j) W[i][j] += (p[i] * p[j]) / N;
      }
    }
  }
  return W;
}

export function energy(W: number[][], s: Pattern): number {
  let e = 0;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) e += W[i][j] * s[i] * s[j];
  }
  return -0.5 * e;
}

export function overlap(a: Pattern, b: Pattern): number {
  let same = 0;
  for (let i = 0; i < N; i++) if (a[i] === b[i]) same++;
  return same / N;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function corrupt(pattern: Pattern, flipFraction: number, seed: number): Pattern {
  const rng = mulberry32(seed);
  const out = [...pattern];
  const flips = Math.round(flipFraction * N);
  const idx = Array.from({ length: N }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  for (let k = 0; k < flips; k++) out[idx[k]] = -out[idx[k]];
  return out;
}

export interface RecallResult {
  history: Pattern[]; // state before any update, then after each sweep
  energies: number[];
  final: Pattern;
  accuracy: number; // overlap with target
  converged: boolean;
  sweeps: number;
}

export function recall(W: number[][], start: Pattern, target: Pattern, seed = 42, maxSweeps = 30): RecallResult {
  const rng = mulberry32(seed);
  const s = [...start];
  const history: Pattern[] = [[...s]];
  const energies: number[] = [energy(W, s)];
  let converged = false;
  let sweeps = 0;

  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    sweeps++;
    const order = Array.from({ length: N }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let changed = false;
    for (const i of order) {
      let h = 0;
      for (let j = 0; j < N; j++) h += W[i][j] * s[j];
      const next = h > 0 ? 1 : h < 0 ? -1 : s[i];
      if (next !== s[i]) {
        s[i] = next;
        changed = true;
      }
    }
    history.push([...s]);
    energies.push(energy(W, s));
    if (!changed) {
      converged = true;
      break;
    }
  }

  return { history, energies, final: s, accuracy: overlap(s, target), converged, sweeps };
}
