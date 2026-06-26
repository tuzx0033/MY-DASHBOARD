/**
 * KPI Sell-in / Sell-out đa tháng: parse số từ API, gộp tổng, sort tháng MM/yyyy.
 * Dùng từ Dashboard (DatePicker multi-month + getTargetMain từng tháng).
 */

/** Chuỗi hoặc số KPI từ API → VND để cộng nhiều tháng */
export function parseSellAmountToVnd(value) {
  if (value == null) return 0;
  if (typeof value === 'number' && Number.isFinite(value)) return value;

  const raw = String(value).trim();
  if (!raw) return 0;

  const compact = raw.replace(/\s/g, '');

  // Số nguyên có phẩy phân nhóm nghìn (en-US), vd "336,972,000", "21,950,187,600".
  // Phải xử lý trước nhánh regex dưới: pattern cũ chỉ khớp "336,972" → parseFloat 336.972 → * 1e9 → sai ~337 tỷ.
  if (/^-?\d{1,3}(,\d{3})*$/.test(compact)) {
    const n = parseInt(compact.replace(/,/g, ''), 10);
    return Number.isFinite(n) ? n : 0;
  }

  // Chỉ gồm chữ số → coi là VND nguyên (vd "15000000000")
  if (/^-?\d+$/.test(compact)) {
    const n = parseInt(compact, 10);
    return Number.isFinite(n) ? n : 0;
  }

  const numMatch = raw.match(/-?[\d]+(?:[.,]\d+)?/);
  if (!numMatch) return 0;
  const num = parseFloat(numMatch[0].replace(',', '.'));
  if (!Number.isFinite(num)) return 0;

  const u = raw.normalize('NFC');
  const lower = u.toLowerCase();
  if (u.includes('Tỷ') || lower.includes('ty')) return num * 1_000_000_000;
  if (u.includes('triệu') || u.includes('Triệu')) return num * 1_000_000;
  if (u.includes('Tr')) return num * 1_000_000;
  // Số lớn không ghi đơn vị → VND
  if (num >= 1_000_000) return num;
  // Số nhỏ kiểu "21.5" không kèm đơn vị → coi là Tỷ (theo convention dashboard cũ)
  return num * 1_000_000_000;
}

export function formatVndCompact(vnd) {
  if (vnd >= 1_000_000_000) return `${(vnd / 1_000_000_000).toFixed(1)} Tỷ`;
  if (vnd >= 1_000_000) return `${Math.round(vnd / 1_000_000).toLocaleString('vi-VN')} Tr`;
  return `${Math.round(vnd).toLocaleString('vi-VN')}`;
}

/** Gộp nhiều tháng: cộng (tổng) giá trị Sell-in/out; % là trung bình các tháng */
export function aggregateTargetMainRows(results) {
  const valid = results.filter(Boolean);
  if (valid.length === 0) return null;
  if (valid.length === 1) return valid[0];

  let inSum = 0;
  let outSum = 0;
  const pIn = [];
  const pOut = [];

  for (const r of valid) {
    inSum += parseSellAmountToVnd(r.sellIn?.value);
    outSum += parseSellAmountToVnd(r.sellOut?.value);

    pIn.push(parseFloat(String(r.sellIn?.pct ?? '').replace('%', '').replace(',', '.')) || 0);
    pOut.push(parseFloat(String(r.sellOut?.pct ?? '').replace('%', '').replace(',', '.')) || 0);
  }

  const avg = (arr) =>
    arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;

  const formatNumberWithComma = (value) =>
    Math.round(value).toLocaleString('en-US');

  return {
    sellIn: {
      value: formatNumberWithComma(inSum),
      pct: `${avg(pIn)}%`,
      growth: '',
    },
    sellOut: {
      value: formatNumberWithComma(outSum),
      pct: `${avg(pOut)}%`,
      growth: '',
    },
  };
}

/** MM/yyyy sort theo thời gian (không dùng sort() mặc định — sort chuỗi sai giữa các năm) */
export function sortMonthKeysChronologically(keys) {
  if (!keys?.length) return [];
  return [...keys].sort((a, b) => {
    const [ma, ya] = a.split('/').map(Number);
    const [mb, yb] = b.split('/').map(Number);
    return ya - yb || ma - mb;
  });
}

/** MM/yyyy → Date đầu tháng, sort tăng dần (cho react-datepicker selectsMultiple) */
export function monthKeysToSortedDates(keys) {
  if (!keys?.length) return [];
  return sortMonthKeysChronologically(keys).map((key) => {
    const [m, y] = key.split('/');
    return new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
  });
}

export function datesToSortedMonthKeys(dates) {
  if (!dates?.length) return [];
  const uniq = [...new Set(dates.map((d) => `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`))];
  return sortMonthKeysChronologically(uniq);
}
