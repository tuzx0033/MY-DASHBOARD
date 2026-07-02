import { describe, test, expect } from 'vitest';
import {
  parseSellAmountToVnd,
  formatVndCompact,
  aggregateTargetMainRows,
  sortMonthKeysChronologically,
  monthKeysToSortedDates,
  datesToSortedMonthKeys,
} from '../sellInOutKpi.js';

describe('parseSellAmountToVnd', () => {
  test('số nguyên có phẩy phân nhóm nghìn (bug cũ: "336,972" → 336.972 tỷ)', () => {
    expect(parseSellAmountToVnd('336,972,000')).toBe(336_972_000);
    expect(parseSellAmountToVnd('21,950,187,600')).toBe(21_950_187_600);
  });

  test('chuỗi toàn chữ số → VND nguyên', () => {
    expect(parseSellAmountToVnd('15000000000')).toBe(15_000_000_000);
  });

  test('có đơn vị Tỷ / triệu / Tr', () => {
    expect(parseSellAmountToVnd('3.2 Tỷ')).toBe(3_200_000_000);
    expect(parseSellAmountToVnd('500 triệu')).toBe(500_000_000);
    expect(parseSellAmountToVnd('1.5 Tr')).toBe(1_500_000);
  });

  test('số nhỏ không đơn vị → coi là Tỷ (convention dashboard cũ)', () => {
    expect(parseSellAmountToVnd('21.5')).toBe(21_500_000_000);
    expect(parseSellAmountToVnd('21,5')).toBe(21_500_000_000);
  });

  test('số lớn không đơn vị → VND', () => {
    expect(parseSellAmountToVnd(1_000_000)).toBe(1_000_000);
  });

  test('input số / null / rỗng / rác', () => {
    expect(parseSellAmountToVnd(123)).toBe(123);
    expect(parseSellAmountToVnd(null)).toBe(0);
    expect(parseSellAmountToVnd('')).toBe(0);
    expect(parseSellAmountToVnd('abc')).toBe(0);
  });
});

describe('formatVndCompact', () => {
  test('tỷ với 1 số thập phân', () => {
    expect(formatVndCompact(21_950_187_600)).toBe('22.0 Tỷ');
    expect(formatVndCompact(1_500_000_000)).toBe('1.5 Tỷ');
  });

  test('triệu làm tròn', () => {
    expect(formatVndCompact(336_972_000)).toBe('337 Tr');
  });
});

describe('aggregateTargetMainRows', () => {
  const row = (inVal, inPct, outVal, outPct) => ({
    sellIn: { value: inVal, pct: inPct, growth: '' },
    sellOut: { value: outVal, pct: outPct, growth: '' },
  });

  test('null/rỗng → null', () => {
    expect(aggregateTargetMainRows([])).toBeNull();
    expect(aggregateTargetMainRows([null, undefined])).toBeNull();
  });

  test('1 tháng → trả nguyên row', () => {
    const r = row('1,000,000', '50%', '2,000,000', '60%');
    expect(aggregateTargetMainRows([r])).toBe(r);
  });

  test('nhiều tháng: cộng tổng value, % trung bình', () => {
    const agg = aggregateTargetMainRows([
      row('1,000,000', '50%', '2,000,000', '60%'),
      row('3,000,000', '70%', '4,000,000', '80%'),
    ]);
    expect(agg.sellIn.value).toBe('4,000,000');
    expect(agg.sellIn.pct).toBe('60%');
    expect(agg.sellOut.value).toBe('6,000,000');
    expect(agg.sellOut.pct).toBe('70%');
  });
});

describe('sortMonthKeysChronologically', () => {
  test('sort theo thời gian, không phải theo chuỗi', () => {
    expect(sortMonthKeysChronologically(['01/2026', '12/2025', '03/2026'])).toEqual([
      '12/2025', '01/2026', '03/2026',
    ]);
  });

  test('không mutate mảng gốc', () => {
    const input = ['02/2026', '01/2026'];
    sortMonthKeysChronologically(input);
    expect(input).toEqual(['02/2026', '01/2026']);
  });

  test('rỗng / null → []', () => {
    expect(sortMonthKeysChronologically([])).toEqual([]);
    expect(sortMonthKeysChronologically(null)).toEqual([]);
  });
});

describe('monthKeysToSortedDates ⇄ datesToSortedMonthKeys', () => {
  test('MM/yyyy → Date đầu tháng, sort tăng dần', () => {
    const dates = monthKeysToSortedDates(['03/2026', '01/2026']);
    expect(dates).toEqual([new Date(2026, 0, 1), new Date(2026, 2, 1)]);
  });

  test('round-trip giữ nguyên keys (dedupe + sort)', () => {
    const keys = ['01/2026', '03/2026'];
    const roundTrip = datesToSortedMonthKeys(monthKeysToSortedDates([...keys, '03/2026']));
    expect(roundTrip).toEqual(keys);
  });
});
