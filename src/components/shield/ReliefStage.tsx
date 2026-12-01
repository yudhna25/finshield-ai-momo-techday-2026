'use client';

import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { animate, type JSAnimation } from 'animejs';
import type { RiskLevel, RiskVerdict } from '@/shared/types';
import { useFinShieldTheme } from '@/components/shared/ThemeProvider';
import { plainTitle } from '@/components/shared/plain-copy';

/**
 * Bàn soi "nổi khối" (ADR-009): bằng chứng nằm trên một tấm phẳng; tia UV quét qua,
 * vùng có dấu hiệu lừa đảo dựng thành khối — càng cao càng nguy hiểm.
 * - anime.js điều khiển `sweep` (tia quét) và `heat` (độ "nóng" của khối).
 * - Nhịp mang nghĩa: an toàn quét chậm, nguy hiểm quét gấp.
 * - Kết quả thật: mỗi tín hiệu của phán quyết là một cụm khối, chiều cao theo mức nghiêm trọng.
 * - prefers-reduced-motion: vẽ khung tĩnh đã nổi sẵn, không quét.
 */

export interface ReliefHandle {
  /** Làm nguội khối trong `ms` (phanh nhận thức 15 giây). */
  cool: (ms: number) => void;
  /** Trả nhiệt về như cũ. */
  warm: () => void;
}

type Tone = 'lime' | 'uv' | 'safe' | 'danger';
interface Label { i: number; j: number; text: string; tone: Tone; dock: 'l' | 'r'; row: number }
interface Field { C: number; R: number; h: number[][]; labels: Label[] }

interface ReliefStageProps {
  /** Phán quyết thật (màn kết quả). Không có → bàn soi mẫu (bill hư cấu) hoặc trạng thái đang soi. */
  verdict?: RiskVerdict | null;
  /** Đang chờ phán quyết: tấm phẳng, tia quét liên tục. */
  scanning?: boolean;
  /** Lặp lại cảnh quét (màn chờ). */
  loop?: boolean;
  ariaLabel: string;
  className?: string;
  /** Mép trên (px) của dải nhãn bằng chứng — đặt dưới HUD của khung để nhãn không đè chữ HUD. */
  labelTop?: number;
}

const RAMPS = {
  // Đen trắng (redesign 30/11): xám đậm dần theo độ nguy hiểm, chỉ mức cao nhất mới đỏ.
  dark: [[0, '#1a1a1a'], [6, '#2e2e2e'], [22, '#6b6b6b'], [38, '#bdbdbd'], [68, '#f5f5f5'], [84, '#ff4040']],
  light: [[0, '#e5e5e5'], [6, '#cfcfcf'], [22, '#9a9a9a'], [38, '#5c5c5c'], [68, '#262626'], [84, '#d11f1f']],
} as const;
const LASER = { dark: '#ffffff', light: '#0a0a0a' } as const;
const TONE = {
  dark: { lime: '#ffffff', uv: '#d4d4d4', safe: '#9be7ff', danger: '#ff7474' },
  light: { lime: '#0a0a0a', uv: '#404040', safe: '#0a6e8f', danger: '#c81e1e' },
} as const;
const SEVERITY_PEAK: Record<RiskLevel, number> = { SAFE: 5, CAUTION: 44, HIGH: 72, CRITICAL: 94 };
const SWEEP_MS: Record<RiskLevel, number> = { SAFE: 3400, CAUTION: 2600, HIGH: 2100, CRITICAL: 1800 };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const SHADE_CACHE = new Map<string, string>();
function shade(hex: string, f: number) {
  const key = `${hex}|${f}`;
  const hit = SHADE_CACHE.get(key);
  if (hit) return hit;
  const n = parseInt(hex.slice(1), 16);
  const out = `rgb(${Math.round((n >> 16) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`;
  SHADE_CACHE.set(key, out);
  return out;
}
function pick(ramp: readonly (readonly [number, string])[], v: number) {
  let c = ramp[0][1];
  for (const [t, col] of ramp) if (v >= t) c = col;
  return c;
}
function clip(text: string, max = 64) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** Ngắt nhãn bằng chứng thành tối đa 2 dòng trong `maxW` px (dòng 2 mới cắt bằng "…" nếu vẫn quá dài). */
function wrapLabel(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  if (ctx.measureText(text).width <= maxW) return [text];
  const words = text.split(' ');
  let line1 = '';
  let i = 0;
  for (; i < words.length; i++) {
    const next = line1 ? `${line1} ${words[i]}` : words[i];
    if (line1 && ctx.measureText(next).width > maxW) break;
    line1 = next;
  }
  const rest = words.slice(i).join(' ');
  let line2 = rest;
  while (line2.length > 1 && ctx.measureText(`${line2}…`).width > maxW) line2 = line2.slice(0, -1);
  if (line2 !== rest) line2 = `${line2.trimEnd()}…`;
  return line2 ? [line1, line2] : [line1];
}

/** Bill chuyển khoản mẫu (hư cấu) có vùng số tiền bị sửa — chỉ dùng ở màn chờ, luôn gắn nhãn minh hoạ. */
function demoBill(): Field {
  const r = rng(7);
  const C = 34, R = 22;
  const h: number[][] = [];
  for (let i = 0; i < C; i++) {
    h[i] = [];
    for (let j = 0; j < R; j++) {
      const paper = i >= 2 && i <= 31 && j >= 1 && j <= 20;
      let v = paper ? 1.2 + r() * 1.2 : 0;
      if (paper && [3, 5, 12, 14, 16, 18].includes(j) && (i * 7 + j * 3) % 11 > 2 && i < 26) v = 4 + r() * 2;
      if (j >= 2 && j <= 3 && i >= 3 && i <= 7) v = 7 + r() * 3;
      if (j >= 9 && j <= 10 && i >= 9 && i <= 27) v = 46 + r() * 50 * (1 - Math.abs(i - 18) / 10);
      if (j === 8 && i >= 12 && i <= 24) v = 20 + r() * 14;
      if (j >= 15 && j <= 19 && i >= 25 && i <= 30 && (i + j) % 2 === 0) v = 5 + r() * 2;
      h[i][j] = v;
    }
  }
  return {
    C, R, h,
    labels: [
      { i: 18, j: 9, text: 'Số tiền 8.500.000đ có dấu hiệu bị sửa', tone: 'lime', dock: 'r', row: 0 },
      { i: 5, j: 2, text: 'Ảnh từng mở bằng Photoshop', tone: 'uv', dock: 'l', row: 1 },
    ],
  };
}

/** Tấm phẳng (đang soi, chưa có kết quả). */
function plate(): Field {
  const r = rng(11);
  const C = 32, R = 18;
  const h = Array.from({ length: C }, (_, i) =>
    Array.from({ length: R }, (_, j) => (i >= 2 && i <= 29 && j >= 1 && j <= 16 ? 1 + r() * 1.6 : 0)),
  );
  return { C, R, h, labels: [] };
}

/** Bản đồ bằng chứng thật: mỗi tín hiệu = một cụm khối; chiều cao = mức nghiêm trọng của tín hiệu. */
function evidenceField(verdict: RiskVerdict): Field {
  const r = rng(verdict.riskScore * 31 + verdict.signals.length);
  const base = plate();
  const { C, R, h } = base;
  const SLOTS: Array<[number, number]> = [[16, 8], [7, 5], [24, 12], [9, 13], [24, 4], [15, 14]];
  const ranked = [...verdict.signals]
    .filter((s) => s.severity !== 'SAFE')
    .sort((a, b) => SEVERITY_PEAK[b.severity] - SEVERITY_PEAK[a.severity])
    .slice(0, SLOTS.length);
  ranked.forEach((s, k) => {
    const [ci, cj] = SLOTS[k];
    const peak = SEVERITY_PEAK[s.severity];
    for (let i = ci - 3; i <= ci + 3; i++)
      for (let j = cj - 1; j <= cj + 1; j++) {
        if (i < 0 || j < 0 || i >= C || j >= R) continue;
        const fall = 1 - Math.abs(i - ci) / 4.2 - Math.abs(j - cj) * 0.14;
        h[i][j] = Math.max(h[i][j], peak * Math.max(0.25, fall) * (0.82 + r() * 0.18));
      }
  });
  const labels: Label[] =
    ranked.length === 0
      ? [{ i: 16, j: 8, text: 'Không thấy điểm nào đáng ngờ', tone: 'safe', dock: 'r', row: 0 }]
      : ranked.slice(0, 2).map((s, k) => ({
          i: SLOTS[k][0],
          j: SLOTS[k][1],
          text: clip(plainTitle(s.title)),
          tone: s.severity === 'CRITICAL' || s.severity === 'HIGH' ? 'danger' : 'uv',
          dock: k === 0 ? 'r' : 'l',
          row: k,
        }));
  return { C, R, h, labels };
}

export const ReliefStage = forwardRef<ReliefHandle, ReliefStageProps>(function ReliefStage(
  { verdict, scanning = false, loop = false, ariaLabel, className = '', labelTop = 56 },
  ref,
) {
  const labelTopRef = useRef(labelTop);
  labelTopRef.current = labelTop;
  const { theme } = useFinShieldTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({ sweep: -3, heat: 1 });
  const drawRef = useRef<(hq?: boolean) => void>(() => {});
  const heatAnim = useRef<JSAnimation | null>(null);

  const field = useMemo<Field>(() => {
    if (verdict) return evidenceField(verdict);
    return scanning ? plate() : demoBill();
  }, [verdict, scanning]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const mode = theme === 'light' ? 'light' : 'dark';
    const ramp = RAMPS[mode];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const monoFamily =
      getComputedStyle(document.documentElement).getPropertyValue('--font-jetbrains-mono').trim() || 'monospace';
    let W = 0, H = 0, cw = 10, ch = 6, ox = 0, oy = 0;
    // Nhãn đã ngắt dòng, tính lại mỗi khi khung đổi cỡ (không đo chữ ở từng khung hình).
    let labelLines: string[][] = [];

    const fit = () => {
      const rect = canvas.getBoundingClientRect();
      // Hiệu năng: giới hạn mật độ điểm ảnh 1.5× (canvas 2× tốn gấp ~1.8 lần mà mắt khó phân biệt).
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      W = rect.width;
      H = rect.height;
      canvas.width = Math.max(1, W * dpr);
      canvas.height = Math.max(1, H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const span = field.C + field.R;
      cw = Math.min((W * 0.86) / span, (H * 0.9) / (span * 0.58 + 9));
      ch = cw * 0.58;
      ox = W / 2 + ((field.R - field.C) * cw) / 2;
      oy = H / 2 - (span * ch) / 2 + cw * 3.2;
      // Khung hẹp: dời gốc isometric xuống dưới dải nhãn để hộp nhãn không che đỉnh khối cao nhất
      // (giới hạn bởi khoảng trống còn lại ở đáy khung).
      if (W < 480 && field.labels.length > 0) {
        ctx.font = `600 12.5px ${monoFamily}`;
        const maxTextW = Math.min(W * 0.7, 440) - 16;
        let bandBottom = labelTopRef.current;
        for (const L of field.labels) bandBottom += 10 + wrapLabel(ctx, L.text, maxTextW).length * 16 + 10;
        const unitPx = cw * 0.055;
        let reliefTop = Infinity;
        for (let i = 0; i < field.C; i++)
          for (let j = 0; j < field.R; j++) {
            const top = oy + (i + j) * ch - ch - (1.5 + field.h[i][j] * unitPx * 3.2);
            if (top < reliefTop) reliefTop = top;
          }
        const need = bandBottom + 6 - reliefTop;
        const room = H - 12 - (oy + span * ch + ch);
        if (need > 0) oy += Math.min(need, Math.max(0, room));
      }
      ctx.font = `600 12.5px ${monoFamily}`;
      const maxLabelW = Math.min(W * 0.7, 440) - 16;
      labelLines = field.labels.map((L) => wrapLabel(ctx, L.text, maxLabelW));
    };

    const prismOn = (c: CanvasRenderingContext2D, X: number, Y: number, hpx: number, top: string) => {
      c.fillStyle = shade(top, 0.5);
      c.beginPath(); c.moveTo(X - cw, Y); c.lineTo(X, Y + ch); c.lineTo(X, Y + ch - hpx); c.lineTo(X - cw, Y - hpx); c.fill();
      c.fillStyle = shade(top, 0.72);
      c.beginPath(); c.moveTo(X + cw, Y); c.lineTo(X, Y + ch); c.lineTo(X, Y + ch - hpx); c.lineTo(X + cw, Y - hpx); c.fill();
      c.fillStyle = top;
      c.beginPath(); c.moveTo(X, Y - ch - hpx); c.lineTo(X + cw, Y - hpx); c.lineTo(X, Y + ch - hpx); c.lineTo(X - cw, Y - hpx); c.fill();
    };
    const prism = (X: number, Y: number, hpx: number, top: string) => prismOn(ctx, X, Y, hpx, top);
    const floorOn = (c: CanvasRenderingContext2D, X: number, Y: number) => {
      c.fillStyle = mode === 'dark' ? '#111111' : '#dcdcdc';
      c.beginPath(); c.moveTo(X, Y - ch); c.lineTo(X + cw, Y); c.lineTo(X, Y + ch); c.lineTo(X - cw, Y); c.fill();
    };

    /*
     * Hiệu năng: khối thấp (≤ 2.5) không đổi theo tia quét/độ nóng → vẽ sẵn một lần vào lớp tĩnh.
     * Mỗi khung hình chỉ vẽ lại khối "động" và khối thấp nằm ngay trước khối động (để giữ đúng thứ tự che khuất).
     */
    const isAnimated = (i: number, j: number) => i >= 0 && j >= 0 && i < field.C && j < field.R && field.h[i][j] > 2.5;
    const redraw: boolean[][] = field.h.map((col, i) =>
      col.map((raw, j) =>
        raw > 2.5 || (raw > 0 && (isAnimated(i - 1, j) || isAnimated(i, j - 1) || isAnimated(i - 1, j - 1))),
      ),
    );
    let staticLayer: HTMLCanvasElement | null = null;
    const buildStaticLayer = () => {
      const layer = document.createElement('canvas');
      layer.width = canvas.width;
      layer.height = canvas.height;
      const sc = layer.getContext('2d');
      if (!sc) { staticLayer = null; return; }
      sc.setTransform(canvas.width / Math.max(1, W), 0, 0, canvas.height / Math.max(1, H), 0, 0);
      const unit = cw * 0.055;
      for (let s = 0; s < field.C + field.R; s++) {
        for (let i = 0; i < field.C; i++) {
          const j = s - i;
          if (j < 0 || j >= field.R) continue;
          const raw = field.h[i][j];
          if (raw > 2.5) continue;
          const X = ox + (i - j) * cw;
          const Y = oy + (i + j) * ch;
          if (raw === 0) floorOn(sc, X, Y);
          else prismOn(sc, X, Y, 1.5 + raw * unit * 3.2, pick(ramp, raw));
        }
      }
      staticLayer = layer;
    };

    /**
     * `hq` = khung "đứng yên": vẽ quầng sáng (shadowBlur) cho khối cao. Trong lúc hoạt ảnh chạy, bỏ quầng sáng
     * vì shadowBlur làm mờ Gaussian từng khối — đây là nguyên nhân chính gây giật trên máy yếu.
     */
    const draw = (hq = false) => {
      const { sweep, heat } = state.current;
      ctx.clearRect(0, 0, W, H);
      ctx.shadowBlur = 0;
      if (staticLayer) ctx.drawImage(staticLayer, 0, 0, W, H);
      const unit = cw * 0.055;
      const heightOf = (raw: number, i: number) => {
        const rev = Math.max(0, Math.min(1, (sweep - i) / 3));
        const eased = 1 - Math.pow(1 - rev, 3);
        return raw <= 2.5 ? raw : raw * eased * (raw > 8 ? heat : 1);
      };
      for (let s = 0; s < field.C + field.R; s++) {
        for (let i = 0; i < field.C; i++) {
          const j = s - i;
          if (j < 0 || j >= field.R) continue;
          if (staticLayer && !redraw[i][j]) continue;
          const raw = field.h[i][j];
          const X = ox + (i - j) * cw;
          const Y = oy + (i + j) * ch;
          if (raw === 0) {
            ctx.shadowBlur = 0;
            floorOn(ctx, X, Y);
            continue;
          }
          const v = heightOf(raw, i);
          const top = pick(ramp, v);
          if (hq && v > 36 && mode === 'dark') { ctx.shadowColor = top; ctx.shadowBlur = 14; } else ctx.shadowBlur = 0;
          prism(X, Y, 1.5 + v * unit * 3.2, top);
        }
      }
      ctx.shadowBlur = 0;
      if (!reduce && sweep > -1 && sweep < field.C + 1) {
        const a = { x: ox + sweep * cw, y: oy + sweep * ch };
        const b = { x: ox + (sweep - field.R) * cw, y: oy + (sweep + field.R) * ch };
        const hgt = cw * 9;
        ctx.fillStyle = mode === 'dark' ? 'rgba(123,92,255,.14)' : 'rgba(91,63,224,.10)';
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x, b.y - hgt); ctx.lineTo(a.x, a.y - hgt); ctx.fill();
        ctx.strokeStyle = LASER[mode]; ctx.lineWidth = 2; ctx.shadowColor = LASER[mode]; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.shadowBlur = 0;
      }
      ctx.font = `600 12.5px ${monoFamily}`;
      // Nhãn xếp dưới dải HUD, rộng tối đa 70% khung, ngắt 2 dòng thay vì cắt cụt (đã ngắt sẵn trong fit()).
      // Hai lượt: vẽ hết đường dẫn trước, rồi mới vẽ hộp nhãn đặc lên trên để đường không cắt qua chữ.
      let boxTop = labelTopRef.current;
      const placed: Array<{ lines: string[]; bx: number; top: number; w: number; h: number; col: string; rev: number }> = [];
      for (let li = 0; li < field.labels.length; li++) {
        const L = field.labels[li];
        const lines = labelLines[li] ?? [L.text];
        const boxH = 10 + lines.length * 16;
        const top = boxTop;
        boxTop += boxH + 10;
        const rev = Math.max(0, Math.min(1, (sweep - L.i - 3) / 3));
        if (rev <= 0) continue;
        const raw = field.h[L.i][L.j];
        const X = ox + (L.i - L.j) * cw;
        const Y = oy + (L.i + L.j) * ch - (1.5 + heightOf(raw, L.i) * unit * 3.2) - ch;
        const col = TONE[mode][L.tone];
        const w = Math.max(...lines.map((ln) => ctx.measureText(ln).width)) + 16;
        const right = L.dock !== 'l';
        const bx = right ? Math.max(8, W - 20 - w) : 20;
        ctx.globalAlpha = rev;
        ctx.strokeStyle = col; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(X, Y);
        if (X >= bx && X <= bx + w) {
          ctx.lineTo(X, top + boxH); // khối nằm dưới hộp: nối thẳng vào mép dưới
        } else {
          const ty = top + boxH / 2;
          ctx.lineTo(X, ty);
          ctx.lineTo(X < bx ? bx : bx + w, ty); // nối vào mép bên gần nhất
        }
        ctx.stroke();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X, Y, 3, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        placed.push({ lines, bx, top, w, h: boxH, col, rev });
      }
      for (const p of placed) {
        ctx.globalAlpha = p.rev;
        ctx.fillStyle = mode === 'dark' ? '#141414' : '#ffffff';
        ctx.strokeStyle = p.col; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(p.bx, p.top, p.w, p.h, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = p.col;
        p.lines.forEach((ln, k) => ctx.fillText(ln, p.bx + 8, p.top + 17 + k * 16));
        ctx.globalAlpha = 1;
      }
    };
    drawRef.current = draw;

    fit();
    buildStaticLayer();
    const ro = new ResizeObserver(() => { fit(); buildStaticLayer(); draw(true); });
    ro.observe(canvas);

    const span = field.C + 6;
    state.current.heat = 1;
    let sweepAnim: JSAnimation | null = null;
    let io: IntersectionObserver | null = null;
    if (reduce) {
      state.current.sweep = span;
      draw(true);
    } else {
      state.current.sweep = -3;
      const level = verdict?.riskLevel;
      sweepAnim = animate(state.current, {
        sweep: span,
        duration: scanning ? 1500 : level ? SWEEP_MS[level] : 2600,
        delay: 150,
        ease: scanning ? 'linear' : 'outQuad',
        loop: scanning || loop,
        loopDelay: scanning ? 0 : 2800,
        onUpdate: () => draw(false),
        onLoop: () => draw(true),
        onComplete: () => draw(true),
      });
      // Hiệu năng: dừng hoạt ảnh khi bàn soi khuất khỏi màn hình (cuộn đi chỗ khác), chạy tiếp khi quay lại.
      if (typeof IntersectionObserver !== 'undefined') {
        io = new IntersectionObserver(
          ([entry]) => {
            if (!sweepAnim || sweepAnim.completed) return;
            if (entry.isIntersecting) sweepAnim.resume();
            else sweepAnim.pause();
          },
          { threshold: 0.05 },
        );
        io.observe(canvas);
      }
    }
    return () => {
      ro.disconnect();
      io?.disconnect();
      sweepAnim?.pause();
      heatAnim.current?.pause();
    };
  }, [field, theme, scanning, loop, verdict?.riskLevel]);

  useImperativeHandle(ref, () => ({
    cool(ms: number) {
      heatAnim.current?.pause();
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) { state.current.heat = 0.12; drawRef.current(true); return; }
      heatAnim.current = animate(state.current, {
        heat: 0.12, duration: ms, ease: 'linear',
        onUpdate: () => drawRef.current(false), onComplete: () => drawRef.current(true),
      });
    },
    warm() {
      heatAnim.current?.pause();
      heatAnim.current = animate(state.current, {
        heat: 1, duration: 500, ease: 'outCubic',
        onUpdate: () => drawRef.current(false), onComplete: () => drawRef.current(true),
      });
    },
  }), []);

  return (
    <div className={`fs-stage ${className}`}>
      <canvas ref={canvasRef} role="img" aria-label={ariaLabel} className="block h-full w-full" />
      {field.labels.length > 0 && (
        <ul className="sr-only">
          {field.labels.map((l) => (
            <li key={`${l.i}-${l.j}`}>{l.text}</li>
          ))}
        </ul>
      )}
      <span className="fs-stage-corner left-3 top-3 border-l border-t" aria-hidden="true" />
      <span className="fs-stage-corner right-3 top-3 border-r border-t" aria-hidden="true" />
      <span className="fs-stage-corner bottom-3 left-3 border-b border-l" aria-hidden="true" />
      <span className="fs-stage-corner bottom-3 right-3 border-b border-r" aria-hidden="true" />
    </div>
  );
});
