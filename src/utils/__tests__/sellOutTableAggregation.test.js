import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  formatIntegerVi,
  formatSellOutAmountCompact,
  sumRowAcrossMonths,
  sortMonthKeyStringsAsc,
  cellHasSellOutValue,
  monthColumnHasData,
  getVisibleSellOutMonthKeys,
} from '../sellOutTableAggregation.js';

describe('formatIntegerVi', () => {
  test('phân nhóm nghìn dấu phẩy (en-US, khớp KPI card)', () => {
    expect(formatIntegerVi(1234567)).toBe('1,234,567');
    expect(formatIntegerVi(0)).toBe('0');
  });

  test('null / NaN → chuỗi rỗng', () => {
    expect(formatIntegerVi(null)).toBe('');
    expect(formatIntegerVi(NaN)).toBe('');
  });
});

describe('formatSellOutAmountCompact', () => {
  test('≥ 1 tỉ → "x,xx tỉ" (locale vi-VN, phẩy thập phân)', () => {
    expect(formatSellOutAmountCompact(3_121_381_000)).toBe('3,12 tỉ');
  });

  test('≥ 1 triệu → "x tr"', () => {
    expect(formatSellOutAmountCompact(2_500_000)).toBe('2,5 tr');
  });

  test('< 1 triệu → số nguyên; 0/không hợp lệ → rỗng', () => {
    expect(formatSellOutAmountCompact(999_999)).toBe('999,999');
    expect(formatSellOutAmountCompact(0)).toBe('');
    expect(formatSellOutAmountCompact('abc')).toBe('');
  });
});

describe('sumRowAcrossMonths', () => {
  const dataByMonth = {
    1: { BMT: 100, DB: 50 },
    2: { BMT: 200 },
    3: { BMT: '', DB: 30 },
  };

  test('tổng theo các tháng hiển thị, bỏ qua ô trống', () => {
    expect(sumRowAcrossMonths('BMT', ['1', '2', '3'], dataByMonth)).toBe(300);
    expect(sumRowAcrossMonths('DB', ['1', '2', '3'], dataByMonth)).toBe(80);
  });

  test('dòng không tồn tại → 0', () => {
    expect(sumRowAcrossMonths('XX', ['1', '2'], dataByMonth)).toBe(0);
  });
});

describe('sortMonthKeyStringsAsc', () => {
  test('sort MM/yyyy tăng dần theo thời gian', () => {
    expect(sortMonthKeyStringsAsc(['2/2026', '12/2025', '1/2026'])).toEqual([
      '12/2025', '1/2026', '2/2026',
    ]);
  });
});

describe('cellHasSellOutValue', () => {
  test('0 là giá trị hợp lệ; null/rỗng/NaN thì không', () => {
    expect(cellHasSellOutValue(0)).toBe(true);
    expect(cellHasSellOutValue(-5)).toBe(true);
    expect(cellHasSellOutValue(null)).toBe(false);
    expect(cellHasSellOutValue(undefined)).toBe(false);
    expect(cellHasSellOutValue('')).toBe(false);
    expect(cellHasSellOutValue(NaN)).toBe(false);
  });
});

describe('monthColumnHasData / getVisibleSellOutMonthKeys', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 2)); // tháng 7/2026 → chỉ xét tháng 1..7
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test('tháng có ít nhất 1 ô dữ liệu', () => {
    expect(monthColumnHasData({ 1: { BMT: 5 } }, '1')).toBe(true);
    expect(monthColumnHasData({ 1: { BMT: null } }, '1')).toBe(false);
    expect(monthColumnHasData({}, '1')).toBe(false);
  });

  test('chỉ hiện tháng ≤ tháng hiện tại có dữ liệu, gộp nhiều bảng', () => {
    const t1 = { 1: { BMT: 5 }, 9: { BMT: 7 } }; // tháng 9 > tháng 7 hiện tại → ẩn
    const t2 = { 3: { DB: 0 } }; // 0 vẫn tính là có dữ liệu
    expect(getVisibleSellOutMonthKeys(t1, t2)).toEqual(['1', '3']);
  });
});
