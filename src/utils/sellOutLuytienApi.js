/**
 * Parse RESULT_DATA từ get_luytien_* → format bảng Sell out (rowDefs + dataByMonth).
 * Cột 0: tên khu vực / ngành; cột 1…12: tháng 1…12 năm hiện tại.
 */

import { SELL_OUT_YEAR_MONTH_KEYS } from '../data/sellOutTablesMock.js';

function isTotalRowName(name) {
  const n = String(name).trim();
  return /^(grand\s*total|total|tổng\s*cộng)$/i.test(n);
}

function displayRowName(name) {
  const raw = String(name).trim();
  if (isTotalRowName(raw)) return 'Tổng cộng';
  // API có thể trả TB_01, TB_02 — hiển thị gọn TB1, TB2 (giữ BMT, DB, …)
  return raw.replace(/^TB_0?(\d+)$/i, 'TB$1');
}

/** Khóa gộp dòng trùng (API đôi khi lặp cùng khu vực/ngành nhiều lần) */
function rowDedupKey(label) {
  const raw = String(label).trim();
  if (isTotalRowName(raw)) return '__total__';
  return raw.toUpperCase().replace(/\s+/g, '_');
}

function parseRevenueCell(raw) {
  if (raw == null || String(raw).trim() === '') return null;
  const compact = String(raw).trim().replace(/\s/g, '');
  const n = parseFloat(compact.replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

/** API tăng trưởng: thập phân 0–1 (vd -0.0009) hoặc đã là % */
function parseGrowthCell(raw) {
  if (raw == null || String(raw).trim() === '') return null;
  const n = parseFloat(String(raw).trim().replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  if (n === 0) return 0;
  const pct = Math.abs(n) <= 1 ? n * 100 : n;
  return Math.round(pct * 10) / 10;
}

/**
 * @param {string[][]} rows - RESULT_DATA
 * @param {'revenue'|'growth'} mode
 */
export function buildSellOutTableFromApiRows(rows, mode = 'revenue') {
  const monthKeys = SELL_OUT_YEAR_MONTH_KEYS;
  const parseCell = mode === 'growth' ? parseGrowthCell : parseRevenueCell;

  const dataRows = [];
  let totalRow = null;
  const seenKeys = new Set();

  if (!Array.isArray(rows)) {
    return { rowDefs: [], dataByMonth: Object.fromEntries(monthKeys.map((mk) => [mk, {}])) };
  }

  for (const row of rows) {
    if (!Array.isArray(row) || row.length === 0) continue;
    const label = String(row[0] ?? '').trim();
    if (!label) continue;

    const key = rowDedupKey(label);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const name = displayRowName(label);
    const isTotal = isTotalRowName(label);
    const cells = monthKeys.map((_, i) => parseCell(row[i + 1]));

    const entry = { name, isTotal, cells };
    if (isTotal) totalRow = entry;
    else dataRows.push(entry);
  }

  const ordered = totalRow ? [...dataRows, totalRow] : dataRows;
  const rowDefs = ordered.map(({ name, isTotal }) => ({ name, isTotal }));
  const dataByMonth = Object.fromEntries(monthKeys.map((mk) => [mk, {}]));

  ordered.forEach(({ name, cells }) => {
    monthKeys.forEach((mk, i) => {
      dataByMonth[mk][name] = cells[i];
    });
  });

  return { rowDefs, dataByMonth };
}

export function emptySellOutTable() {
  return {
    rowDefs: [],
    dataByMonth: Object.fromEntries(SELL_OUT_YEAR_MONTH_KEYS.map((mk) => [mk, {}])),
  };
}
