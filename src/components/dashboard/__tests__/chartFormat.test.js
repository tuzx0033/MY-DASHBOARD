import { describe, test, expect } from 'vitest';
import {
  formatThucHienTrDong,
  formatVndShortAxis,
  computeNiceYAxis,
  sortQuanLyHighToLow,
  formatPctThucDat,
  calcThucDatPct,
  resolveThucDatPct,
  isLineCoveredByBar,
  isLineCoveredByPct,
  estimateSvgTextWidth,
} from '../chartFormat.js';

describe('formatThucHienTrDong', () => {
  test('KHÔNG round về "0 tr" khi value > 0 (bug cũ: 400k → "0 tr")', () => {
    expect(formatThucHienTrDong(400_000)).toBe('0.40 tr');
  });

  test('các bậc đơn vị: đ / k / tr', () => {
    expect(formatThucHienTrDong(0)).toBe('0 tr');
    expect(formatThucHienTrDong(500)).toBe('500 đ');
    expect(formatThucHienTrDong(60_000)).toBe('60 k');
    expect(formatThucHienTrDong(1_234_567)).toBe('1.2 tr');
  });
});

describe('formatVndShortAxis', () => {
  test('luôn đơn vị "tr", nghìn phẩy — thập phân chấm', () => {
    expect(formatVndShortAxis(2_000_000_000)).toBe('2,000 tr');
    expect(formatVndShortAxis(500_000_000)).toBe('500 tr');
    expect(formatVndShortAxis(1_400_000)).toBe('1.4 tr');
  });

  test('≤ 0 → "0"', () => {
    expect(formatVndShortAxis(0)).toBe('0');
    expect(formatVndShortAxis(-5)).toBe('0');
  });
});

describe('computeNiceYAxis (memory rule: tick luôn số tròn)', () => {
  test('vd trong doc: raw 1,400.9M → step 400M, max 1,600M', () => {
    const { max, ticks } = computeNiceYAxis(1_400_900_000, 4);
    expect(max).toBe(1_600_000_000);
    expect(ticks).toEqual([0, 400_000_000, 800_000_000, 1_200_000_000, 1_600_000_000]);
  });

  test('mọi tick chia hết cho step (số tròn, không lẻ kiểu "1,400.9 tr")', () => {
    const { max, ticks } = computeNiceYAxis(987_654_321, 4);
    const step = ticks[1];
    ticks.forEach((t) => expect(t % step).toBe(0));
    expect(max).toBeGreaterThanOrEqual(987_654_321);
  });

  test('rawMax không hợp lệ → fallback [0,1]', () => {
    expect(computeNiceYAxis(0)).toEqual({ max: 1, ticks: [0, 1] });
    expect(computeNiceYAxis(NaN)).toEqual({ max: 1, ticks: [0, 1] });
  });
});

describe('sortQuanLyHighToLow', () => {
  test('sort desc theo actual, tie-break theo progress; immutable', () => {
    const input = [
      { name: 'A', actual: 100, progress: 50 },
      { name: 'B', actual: 300, progress: 10 },
      { name: 'C', actual: 100, progress: 80 },
    ];
    const sorted = sortQuanLyHighToLow(input);
    expect(sorted.map((r) => r.name)).toEqual(['B', 'C', 'A']);
    expect(input.map((r) => r.name)).toEqual(['A', 'B', 'C']); // không mutate
  });

  test('không phải mảng → []', () => {
    expect(sortQuanLyHighToLow(null)).toEqual([]);
  });
});

describe('% thực đạt', () => {
  test('formatPctThucDat: 1 số thập phân, dấu chấm', () => {
    expect(formatPctThucDat(87.456)).toBe('87.5%');
    expect(formatPctThucDat(null)).toBe('0.0%');
  });

  test('calcThucDatPct: target ≤ 0 → 0', () => {
    expect(calcThucDatPct(50, 100)).toBe(50);
    expect(calcThucDatPct(50, 0)).toBe(0);
  });

  test('resolveThucDatPct: ưu tiên pct API (normalize 0–1), fallback actual/target', () => {
    expect(resolveThucDatPct({ pct: 0.8745 })).toBe(87.45);
    expect(resolveThucDatPct({ pct: 87.45 })).toBe(87.45);
    expect(resolveThucDatPct({ actual: 30, target: 60 })).toBe(50);
  });
});

describe('isLineCoveredByBar / isLineCoveredByPct (ngưỡng 92%)', () => {
  test('actual ≥ target × 0.92 → ẩn dot/label', () => {
    expect(isLineCoveredByBar({ actual: 92, target: 100 })).toBe(true);
    expect(isLineCoveredByBar({ actual: 91, target: 100 })).toBe(false);
    expect(isLineCoveredByBar({ actual: 10, target: 0 })).toBe(false);
  });

  test('check theo % trực tiếp', () => {
    expect(isLineCoveredByPct(92)).toBe(true);
    expect(isLineCoveredByPct(91.9)).toBe(false);
  });
});

describe('estimateSvgTextWidth', () => {
  test('tỉ lệ theo độ dài chuỗi và font size', () => {
    expect(estimateSvgTextWidth('abcd', 10)).toBeCloseTo(4 * 10 * 0.58);
    expect(estimateSvgTextWidth('', 10)).toBe(0);
    expect(estimateSvgTextWidth(null)).toBe(0);
  });
});
