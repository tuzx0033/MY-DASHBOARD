import { describe, test, expect } from 'vitest';
import { buildGsListFromNvbhDetail } from '../quanLyGsFromNvbhDetail.js';

const rows = [
  { supCode: 'GS01', supName: 'GS Một', asmName: 'BMT_ASM06-Nguyễn A', targetRaw: 100, salesRaw: 90 },
  { supCode: 'GS01', supName: 'GS Một', asmName: 'BMT_ASM06-Nguyễn A', targetRaw: 100, salesRaw: 50 },
  { supCode: 'GS02', supName: 'GS Hai', asmName: 'BMT_ASM06-Nguyễn A', targetRaw: 200, salesRaw: 180 },
  { supCode: 'GS09', supName: 'GS Khác ASM', asmName: 'HN_ASM01-Trần B', targetRaw: 300, salesRaw: 10 },
  { supCode: '', supName: 'Dòng tổng không mã', asmName: 'BMT_ASM06-Nguyễn A', targetRaw: 1, salesRaw: 1 },
];

describe('buildGsListFromNvbhDetail', () => {
  test('lọc theo ASM, gộp target/actual theo GS, sort progress cao → thấp', () => {
    const gs = buildGsListFromNvbhDetail(rows, 'BMT_ASM06');
    expect(gs.map((g) => g.code)).toEqual(['GS02', 'GS01']); // 90% > 70%
    const gs01 = gs.find((g) => g.code === 'GS01');
    expect(gs01).toMatchObject({ target: 200, actual: 140, progress: 70, pct: 70 });
  });

  test('bỏ dòng thiếu mã/tên GS', () => {
    const gs = buildGsListFromNvbhDetail(rows, 'BMT_ASM06');
    expect(gs.some((g) => g.name === 'Dòng tổng không mã')).toBe(false);
  });

  test('target = 0 → progress 0 (không chia cho 0)', () => {
    const gs = buildGsListFromNvbhDetail(
      [{ supCode: 'GS03', supName: 'GS Ba', asmName: 'X_ASM01', targetRaw: 0, salesRaw: 10 }],
      'X_ASM01'
    );
    expect(gs[0].progress).toBe(0);
  });

  test('không có asmCode / rows không phải mảng → []', () => {
    expect(buildGsListFromNvbhDetail(rows, '')).toEqual([]);
    expect(buildGsListFromNvbhDetail(null, 'BMT_ASM06')).toEqual([]);
  });
});
