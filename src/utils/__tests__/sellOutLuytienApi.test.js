import { describe, test, expect } from 'vitest';
import { buildSellOutTableFromApiRows, emptySellOutTable } from '../sellOutLuytienApi.js';

describe('buildSellOutTableFromApiRows — mode revenue', () => {
  test('parse số có phẩy nghìn, dòng Total đổi tên "Tổng cộng" và xếp cuối', () => {
    const rows = [
      ['Grand Total', '1,000,000', '2,000,000'],
      ['BMT', '300,000', ''],
      ['TB_01', '700,000', '500,000'],
    ];
    const { rowDefs, dataByMonth } = buildSellOutTableFromApiRows(rows, 'revenue');
    expect(rowDefs.map((r) => r.name)).toEqual(['BMT', 'TB1', 'Tổng cộng']);
    expect(rowDefs[2].isTotal).toBe(true);
    expect(dataByMonth['1'].BMT).toBe(300000);
    expect(dataByMonth['2'].BMT).toBeNull(); // ô trống
    expect(dataByMonth['1']['Tổng cộng']).toBe(1000000);
  });

  test('dedup dòng lặp (API đôi khi lặp cùng khu vực)', () => {
    const rows = [
      ['BMT', '100'],
      ['BMT', '999'], // dòng lặp — bỏ
    ];
    const { rowDefs, dataByMonth } = buildSellOutTableFromApiRows(rows, 'revenue');
    expect(rowDefs).toHaveLength(1);
    expect(dataByMonth['1'].BMT).toBe(100);
  });

  test('rows không phải mảng → bảng rỗng đủ 12 tháng', () => {
    const { rowDefs, dataByMonth } = buildSellOutTableFromApiRows(null, 'revenue');
    expect(rowDefs).toEqual([]);
    expect(Object.keys(dataByMonth)).toHaveLength(12);
  });
});

describe('buildSellOutTableFromApiRows — mode growth', () => {
  test('thập phân 0–1 → %, đã là % giữ nguyên, làm tròn 1 chữ số', () => {
    const rows = [['BMT', '-0.0009', '0.125', '37.5']];
    const { dataByMonth } = buildSellOutTableFromApiRows(rows, 'growth');
    expect(dataByMonth['1'].BMT).toBe(-0.1); // -0.09% → -0.1
    expect(dataByMonth['2'].BMT).toBe(12.5);
    expect(dataByMonth['3'].BMT).toBe(37.5);
  });

  test('0 giữ nguyên 0 (không nhân 100)', () => {
    const { dataByMonth } = buildSellOutTableFromApiRows([['BMT', '0']], 'growth');
    expect(dataByMonth['1'].BMT).toBe(0);
  });
});

describe('emptySellOutTable', () => {
  test('12 cột tháng rỗng', () => {
    const { rowDefs, dataByMonth } = emptySellOutTable();
    expect(rowDefs).toEqual([]);
    expect(Object.keys(dataByMonth)).toEqual(
      Array.from({ length: 12 }, (_, i) => String(i + 1))
    );
  });
});
