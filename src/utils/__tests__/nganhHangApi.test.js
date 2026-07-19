import { describe, test, expect } from 'vitest';
import { parseTongQuanNganhHangRows } from '../nganhHangApi.js';

describe('parseTongQuanNganhHangRows', () => {
  test('layout 5 cột per-NPP: gộp theo ngành, cộng target/actual', () => {
    // Arrange
    const rows = [
      ['0901162373', 'BỘT ĐẬU', '1,000,000', '955000', '0.000173'],
      ['5701763506', 'BỘT ĐẬU', '500000', '720,000', '0.000131'],
      ['0801299053', 'CHÁO YẾN', '0', '12240000', '0.002223'],
    ];

    // Act
    const result = parseTongQuanNganhHangRows(rows);

    // Assert
    const botDau = result.find((item) => item.name === 'BỘT ĐẬU');
    const chaoYen = result.find((item) => item.name === 'CHÁO YẾN');
    expect(botDau).toMatchObject({ target: 1500000, actual: 1675000 });
    expect(chaoYen).toMatchObject({ target: 0, actual: 12240000 });
  });

  test('layout 5 cột: pct tính lại trên tổng thực hiện, tổng ~100%', () => {
    // Arrange
    const rows = [
      ['NPP1', 'A', '0', '750', '0.1'],
      ['NPP2', 'A', '0', '250', '0.1'],
      ['NPP1', 'B', '0', '1000', '0.1'],
    ];

    // Act
    const result = parseTongQuanNganhHangRows(rows);

    // Assert — không dùng PHANTRAM per-NPP mà tính từ actual/tổng
    expect(result.find((item) => item.name === 'A').pct).toBe(50);
    expect(result.find((item) => item.name === 'B').pct).toBe(50);
    const totalPct = result.reduce((sum, item) => sum + item.pct, 0);
    expect(totalPct).toBeCloseTo(100, 0);
  });

  test('layout 5 cột: tổng thực hiện = 0 thì pct = 0, không NaN', () => {
    // Arrange
    const rows = [
      ['NPP1', 'A', '100', '0', '0'],
      ['NPP2', 'B', '200', '0', '0'],
    ];

    // Act
    const result = parseTongQuanNganhHangRows(rows);

    // Assert
    expect(result.every((item) => item.pct === 0)).toBe(true);
  });

  test('layout 5 cột: bỏ dòng thiếu tên ngành', () => {
    // Arrange
    const rows = [
      ['NPP1', '', '1', '2', '0'],
      ['NPP1', 'A', '1', '2', '0'],
    ];

    // Act
    const result = parseTongQuanNganhHangRows(rows);

    // Assert
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('A');
  });

  test('layout 4 cột cũ (đã gộp): parse thẳng, pct lấy từ PHANTRAM', () => {
    // Arrange
    const rows = [
      ['BỘT ĐẬU', '1,000,000', '955,000', '5.2%'],
      ['CHÁO YẾN', '2000000', '1500000', '48.8%'],
    ];

    // Act
    const result = parseTongQuanNganhHangRows(rows);

    // Assert
    expect(result).toEqual([
      { name: 'BỘT ĐẬU', target: 1000000, actual: 955000, pct: 5.2 },
      { name: 'CHÁO YẾN', target: 2000000, actual: 1500000, pct: 48.8 },
    ]);
  });

  test('rows rỗng hoặc không phải mảng → []', () => {
    expect(parseTongQuanNganhHangRows([])).toEqual([]);
    expect(parseTongQuanNganhHangRows(null)).toEqual([]);
    expect(parseTongQuanNganhHangRows(undefined)).toEqual([]);
  });
});
