/**
 * Hiển thị bảng Sell out theo danh sách tháng MM/yyyy (không gộp cột).
 */

export function formatIntegerVi(n) {
  if (n == null || Number.isNaN(n)) return '';
  // Dùng en-US (dấu phẩy ngăn cách phần ngàn) để khớp KPI card phía trên.
  return new Intl.NumberFormat('en-US').format(Math.round(Number(n)));
}

/**
 * Hiển thị gọn trên mobile (tab Sell-out): tỉ / triệu — dễ đọc hơn full số.
 * vd 3_121_381_000 → "3,12 tỉ"
 */
export function formatSellOutAmountCompact(n) {
  const v = Number(n);
  if (!Number.isFinite(v) || v === 0) return '';
  const abs = Math.abs(v);
  if (abs >= 1_000_000_000) {
    return `${(v / 1_000_000_000).toLocaleString('vi-VN', {
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    })} tỉ`;
  }
  if (abs >= 1_000_000) {
    return `${(v / 1_000_000).toLocaleString('vi-VN', {
      maximumFractionDigits: 1,
      minimumFractionDigits: 0,
    })} tr`;
  }
  return formatIntegerVi(v);
}

/** Tổng một dòng theo các tháng đang hiển thị (bỏ qua ô trống) */
export function sumRowAcrossMonths(rowName, monthKeys, dataByMonth) {
  return monthKeys.reduce((acc, mk) => {
    const v = dataByMonth[mk]?.[rowName];
    if (v == null || v === '' || Number.isNaN(Number(v))) return acc;
    return acc + Number(v);
  }, 0);
}

export function sortMonthKeyStringsAsc(keys) {
  return [...keys].sort((a, b) => {
    const [ma, ya] = a.split('/').map(Number);
    const [mb, yb] = b.split('/').map(Number);
    return ya - yb || ma - mb;
  });
}

/** Ô có giá trị (doanh số hoặc % tăng trưởng, gồm 0) */
export function cellHasSellOutValue(v) {
  if (v === null || v === undefined || v === '') return false;
  if (typeof v === 'number' && Number.isNaN(v)) return false;
  return true;
}

/** Tháng có ít nhất một ô dữ liệu trong bảng */
export function monthColumnHasData(dataByMonth, monthKey) {
  const slice = dataByMonth?.[monthKey];
  if (!slice || typeof slice !== 'object') return false;
  return Object.values(slice).some(cellHasSellOutValue);
}

/**
 * Chỉ hiện tháng 1…12 của năm hiện tại có dữ liệu (gộp từ một hoặc nhiều bảng).
 * @param {Record<string, Record<string, unknown>>[]} dataByMonthList
 */
export function getVisibleSellOutMonthKeys(...dataByMonthList) {
  const maxMonth = new Date().getMonth() + 1;

  return Array.from({ length: maxMonth }, (_, i) => String(i + 1)).filter((mk) =>
    dataByMonthList.some((dbm) => monthColumnHasData(dbm, mk))
  );
}
