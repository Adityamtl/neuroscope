import { useEffect, useRef, useState } from 'react';

export interface Series {
  label: string;
  color: string;
  data: number[];
  dashed?: boolean;
  /** Optional shaded band (e.g. mean ± SEM) drawn behind the line. */
  upper?: number[];
  lower?: number[];
}

interface PlotProps {
  series: Series[];
  xLabel: string;
  yLabel: string;
  height?: number;
  yMin?: number;
  yMax?: number;
  xTicksMax?: number;
  xTickLabels?: string[];
  ariaLabel?: string;
}

function fmt(v: number): string {
  if (!isFinite(v)) return '–';
  const a = Math.abs(v);
  if (a !== 0 && a < 1) return v.toFixed(2);
  if (a >= 100) return Math.round(v).toString();
  return v.toFixed(1);
}

export default function Plot({ series, xLabel, yLabel, height = 240, yMin, yMax, xTicksMax, xTickLabels, ariaLabel }: PlotProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(640);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width < 10) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const padL = 54, padR = 16, padT = 14, padB = 32;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    let lo = yMin ?? Infinity;
    let hi = yMax ?? -Infinity;
    let n = 0;
    for (const s of series) {
      n = Math.max(n, s.data.length);
      if (yMin === undefined) for (const v of s.data) lo = Math.min(lo, v);
      if (yMax === undefined) for (const v of s.data) hi = Math.max(hi, v);
    }
    if (!isFinite(lo) || !isFinite(hi) || n === 0) return;
    if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
    const pad = (hi - lo) * 0.08;
    if (yMin === undefined) lo -= pad;
    if (yMax === undefined) hi += pad;

    const X = (i: number) => padL + (n <= 1 ? 0 : (i / (n - 1)) * plotW);
    const Y = (v: number) => padT + (1 - (v - lo) / (hi - lo)) * plotH;

    // zero line
    ctx.strokeStyle = 'rgba(23,29,36,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, Y(0));
    ctx.lineTo(padL + plotW, Y(0));
    ctx.stroke();

    // grid + y labels
    ctx.font = '11px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillStyle = 'rgba(61,70,82,0.9)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const rawStep = (hi - lo) / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const norm = rawStep / mag;
    const step = (norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10) * mag;
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) {
      const y = Y(v);
      ctx.strokeStyle = 'rgba(23,29,36,0.10)';
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
      ctx.fillText(fmt(v), padL - 8, y);
    }

    // x labels
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let g = 0; g <= 4; g++) {
      const i = Math.round(((n - 1) * g) / 4);
      const label =
        xTickLabels && xTickLabels[i] !== undefined
          ? xTickLabels[i]
          : fmt(xTicksMax !== undefined && n > 1 ? (g / 4) * xTicksMax : i);
      ctx.fillText(label, X(i), padT + plotH + 8);
    }

    // series
    for (const s of series) {
      const stride = Math.max(1, Math.floor(s.data.length / 1200));
      if (s.upper && s.lower) {
        ctx.fillStyle = s.color;
        ctx.globalAlpha = 0.16;
        ctx.beginPath();
        for (let i = 0; i < s.data.length; i += stride) {
          const x = X(i), y = Y(s.upper[i]);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        for (let i = s.data.length - 1; i >= 0; i -= stride) {
          ctx.lineTo(X(i), Y(s.lower[i]));
        }
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.setLineDash(s.dashed ? [6, 4] : []);
      ctx.beginPath();
      for (let i = 0; i < s.data.length; i += stride) {
        const x = X(i), y = Y(s.data[i]);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // axis titles
    ctx.fillStyle = 'rgba(61,70,82,0.95)';
    ctx.textAlign = 'center';
    ctx.fillText(xLabel, padL + plotW / 2, height - 14);
    ctx.save();
    ctx.translate(13, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();
  }, [series, width, height, xLabel, yLabel, yMin, yMax, xTicksMax, xTickLabels]);

  return (
    <div ref={wrapRef} className="plot-wrap">
      <div className="plot-legend" aria-hidden="true">
        {series.map((s) => (
          <span key={s.label} className="legend-item">
            <span className="legend-swatch" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <canvas ref={canvasRef} style={{ width: '100%', height }} role="img" aria-label={ariaLabel ?? `${yLabel} versus ${xLabel} plot`} />
    </div>
  );
}
