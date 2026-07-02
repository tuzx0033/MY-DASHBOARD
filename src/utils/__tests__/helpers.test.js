import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  normalizeAchievementPercent,
  normalizePhoneForTel,
  computeNiceAxisDomain,
  formatCurrencyAxis,
  resolveExecutiveRemainingDays,
} from '../helpers.js';

describe('normalizeAchievementPercent', () => {
  test('thập phân 0–1 từ DMS → % 0–100', () => {
    expect(normalizeAchievementPercent(0.8745)).toBe(87.45);
    expect(normalizeAchievementPercent(0.3719)).toBe(37.19);
  });

  test('đã là % 0–100 → giữ nguyên', () => {
    expect(normalizeAchievementPercent(37.19)).toBe(37.19);
    expect(normalizeAchievementPercent(100)).toBe(100);
  });

  test('chuỗi có %, dấu phẩy thập phân kiểu VN', () => {
    expect(normalizeAchievementPercent('38.1%')).toBe(38.1);
    expect(normalizeAchievementPercent('0,8745')).toBe(87.45);
  });

  test('giá trị biên: 0, 1, âm, không parse được', () => {
    expect(normalizeAchievementPercent(0)).toBe(0);
    expect(normalizeAchievementPercent(1)).toBe(100);
    expect(normalizeAchievementPercent(-5)).toBe(0);
    expect(normalizeAchievementPercent('abc')).toBe(0);
    expect(normalizeAchievementPercent(null)).toBe(0);
    expect(normalizeAchievementPercent(undefined)).toBe(0);
  });
});

describe('normalizePhoneForTel', () => {
  test('0xxxxxxxxx → +84', () => {
    expect(normalizePhoneForTel('0912345678')).toBe('+84912345678');
  });

  test('84xxxxxxxxx và +84 → +84', () => {
    expect(normalizePhoneForTel('84912345678')).toBe('+84912345678');
    expect(normalizePhoneForTel('+84912345678')).toBe('+84912345678');
  });

  test('có khoảng trắng / dấu chấm ngăn cách', () => {
    expect(normalizePhoneForTel('091 234 5678')).toBe('+84912345678');
    expect(normalizePhoneForTel('091.234.5678')).toBe('+84912345678');
  });

  test('rỗng / N/A / không phải số → chuỗi rỗng', () => {
    expect(normalizePhoneForTel('')).toBe('');
    expect(normalizePhoneForTel(null)).toBe('');
    expect(normalizePhoneForTel('N/A')).toBe('');
    expect(normalizePhoneForTel('na')).toBe('');
    expect(normalizePhoneForTel('abc')).toBe('');
  });

  test('số quá ngắn → chuỗi rỗng', () => {
    expect(normalizePhoneForTel('12345')).toBe('');
  });
});

describe('computeNiceAxisDomain', () => {
  test('bước tròn 1/2/2.5/5 × 10^n, mọi tick là số tròn', () => {
    const { domain, ticks } = computeNiceAxisDomain(1000);
    expect(domain[0]).toBe(0);
    expect(domain[1] % ticks[1]).toBe(0); // max chia hết cho step
    ticks.forEach((t) => expect(Number.isInteger(t / ticks[1] || 0) || t === 0).toBe(true));
  });

  test('max ≥ dataMax × (1 + headroom)', () => {
    const { domain } = computeNiceAxisDomain(1000, { headroom: 0.18 });
    expect(domain[1]).toBeGreaterThanOrEqual(1180);
  });

  test('dataMax không hợp lệ → domain auto', () => {
    expect(computeNiceAxisDomain(0)).toEqual({ domain: [0, 'auto'], ticks: undefined });
    expect(computeNiceAxisDomain(-1)).toEqual({ domain: [0, 'auto'], ticks: undefined });
    expect(computeNiceAxisDomain(NaN)).toEqual({ domain: [0, 'auto'], ticks: undefined });
  });
});

describe('formatCurrencyAxis', () => {
  test('tỷ / triệu / số nhỏ', () => {
    expect(formatCurrencyAxis(1_500_000_000)).toBe('1.5 Tỷ');
    expect(formatCurrencyAxis(250_000_000)).toBe('250 Tr');
    expect(formatCurrencyAxis(999)).toBe(999);
  });
});

describe('resolveExecutiveRemainingDays', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 2)); // 02/07/2026
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test('tháng hiện tại → số ngày trong tháng − ngày hôm nay', () => {
    // Tháng 7/2026 có 31 ngày, hôm nay mùng 2 → còn 29
    expect(resolveExecutiveRemainingDays('07/2026', 15)).toBe(29);
  });

  test('tháng đã qua → 0 (bỏ qua CONLAINGAY sai từ API)', () => {
    expect(resolveExecutiveRemainingDays('06/2026', 12)).toBe(0);
    expect(resolveExecutiveRemainingDays('12/2025', 12)).toBe(0);
  });

  test('tháng tương lai → giữ số từ API', () => {
    expect(resolveExecutiveRemainingDays('09/2026', 30)).toBe(30);
  });

  test('input không hợp lệ → trả nguyên apiRemainingDays', () => {
    expect(resolveExecutiveRemainingDays('', 7)).toBe(7);
    expect(resolveExecutiveRemainingDays('07/2026', 'x')).toBe('x');
  });
});
