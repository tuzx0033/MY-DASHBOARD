/**
 * Parse RESULT_DATA của get_tongquan_nganhhang → [{name, target, actual, pct}].
 *
 * Backend 07/2026 đổi layout từ 4 cột đã gộp (NGANHHANG, CHITIEU, THUCHIEN, PHANTRAM)
 * sang 5 cột chi tiết theo NPP (SHOP_CODE, NGANHHANG, CHITIEU, THUCHIEN, PHANTRAM)
 * — trùng layout DMS.PKG_TEST.get_tongquan_nganhhang. Hàm nhận CẢ HAI layout:
 * - 5+ cột: gộp theo NGANHHANG, cộng CHITIEU/THUCHIEN, pct tính lại = actual/tổng actual
 *   (PHANTRAM per-NPP là phân số từng mảnh trên tổng toàn vùng — không dùng trực tiếp).
 * - 4 cột: parse thẳng từng dòng, pct lấy từ PHANTRAM như cũ.
 */

function parseNumber(value) {
  if (!value) return 0;
  return parseFloat(String(value).trim().replace(/[\s,]/g, '')) || 0;
}

/** "38.1%" → 38.1 ; "0,8745" → 0.8745 */
function parsePercentage(value) {
  if (value == null || value === '') return 0;
  const n = parseFloat(String(value).trim().replace(/%/g, '').replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

const PCT_DECIMALS = 1;

/**
 * @param {string[][]} rows - RESULT_DATA (4 cột gộp sẵn hoặc 5+ cột per-NPP)
 * @returns {{name: string, target: number, actual: number, pct: number}[]}
 */
export function parseTongQuanNganhHangRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return [];

  const isPerNppLayout = (rows[0]?.length ?? 0) >= 5;
  if (!isPerNppLayout) {
    return rows
      .map((row) => ({
        name: (row?.[0] || '').toString().trim(),
        target: parseNumber(row?.[1]),
        actual: parseNumber(row?.[2]),
        pct: parsePercentage(row?.[3]),
      }))
      .filter((item) => item.name);
  }

  const byName = new Map();
  for (const row of rows) {
    const name = (row?.[1] || '').toString().trim();
    if (!name) continue;
    const prev = byName.get(name) || { name, target: 0, actual: 0 };
    byName.set(name, {
      name,
      target: prev.target + parseNumber(row?.[2]),
      actual: prev.actual + parseNumber(row?.[3]),
    });
  }
  const merged = Array.from(byName.values());
  const totalActual = merged.reduce((sum, item) => sum + item.actual, 0);
  return merged.map((item) => ({
    ...item,
    pct: totalActual > 0 ? Number(((item.actual / totalActual) * 100).toFixed(PCT_DECIMALS)) : 0,
  }));
}
