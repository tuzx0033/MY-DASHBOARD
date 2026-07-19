/**
 * Query hooks cho DMS API (TanStack Query).
 * Thay thế các useEffect + useState + cờ `cancelled` thủ công ở Dashboard/các tab:
 * cache theo query key (procedure + tháng + tham số), tự dedupe / cancel / retry,
 * stale-while-revalidate. Hook trả về DỮ LIỆU THÔ từ api.js — các phép biến đổi
 * (map màu, gộp tháng, chuẩn hoá %) giữ ở component qua useMemo như cũ để không đổi hành vi.
 */
import { useQuery } from '@tanstack/react-query';
import {
  getTargetMonth,
  getTargetDays,
  getTargetNpp,
  getTargetNv,
  getTargetMain,
  getNvbhDetail,
  getNvbhTongHop,
  getSpTrongTam,
  getTongQuanTopNpp,
  getTongQuanNganhHang,
  getTongQuanNganhHangNpp,
  getCanhBao,
  getCanhBaoDetailNpp,
  getCanhBaoDetailNv,
  getCanhBaoDetailAll,
  getXuhuongYear,
  getXuhuongMonth,
  getQuanLy,
  getQuanLyNv,
  getTongQuanDs,
  getLuytienDs,
  getLuytienTangtruong,
  getLuytienDsNganhhang,
  getLuytienTangtruongNganhhang,
  getTreeShopList,
  getDoPhuThang,
  getDoPhuLuyke,
  getNganhHangThang,
  getNganhHangLuyke,
} from '../services/api.js';

/** MM/yyyy → "1/M/yyyy" (ngày 1 của tháng, không zero-pad tháng) — đúng format p4 mà DMS chờ. */
export function dateFromMonth(selectedMonth) {
  const [month, year] = String(selectedMonth || '').split('/');
  const monthNoZero = (month || '').replace(/^0+/, '') || month;
  const y = parseInt(year, 10) || new Date().getFullYear();
  return `1/${monthNoZero}/${y}`;
}

/** Namespace key để invalidate/debug gọn: ['dms', <procedure>, ...args] */
const key = (...parts) => ['dms', ...parts];

// ————————————————————————————————————————————————
// Nhóm KPI theo tháng Điều hành (luôn bật — Executive + SharedKpiPanel cần ngay)
// ————————————————————————————————————————————————

export function useTargetMonth(selectedMonth) {
  const date = dateFromMonth(selectedMonth);
  return useQuery({
    queryKey: key('targetMonth', date),
    queryFn: () => getTargetMonth(null, null, null, date),
  });
}

export function useTargetDays(selectedMonth) {
  const date = dateFromMonth(selectedMonth);
  return useQuery({
    queryKey: key('targetDays', date),
    queryFn: () => getTargetDays(null, null, null, date),
  });
}

export function useTargetNpp(selectedMonth) {
  const date = dateFromMonth(selectedMonth);
  return useQuery({
    queryKey: key('targetNpp', date),
    queryFn: () => getTargetNpp(null, null, null, date),
    select: (r) => (Array.isArray(r) ? r : []),
  });
}

export function useTargetMain(selectedMonth) {
  const date = dateFromMonth(selectedMonth);
  return useQuery({
    queryKey: key('targetMain', date),
    queryFn: () => getTargetMain(null, null, null, date),
  });
}

export function useTargetNv(selectedMonth) {
  const date = dateFromMonth(selectedMonth);
  return useQuery({
    queryKey: key('targetNv', date),
    queryFn: () => getTargetNv(null, null, null, date),
    select: (r) => (Array.isArray(r) ? r : []),
  });
}

export function useNvbhDetail(selectedMonth) {
  const date = dateFromMonth(selectedMonth);
  return useQuery({
    queryKey: key('nvbhDetail', date),
    queryFn: () => getNvbhDetail(null, null, null, date),
    select: (r) => (Array.isArray(r) ? r : []),
  });
}

export function useNvbhTongHop(selectedMonth) {
  const date = dateFromMonth(selectedMonth);
  return useQuery({
    queryKey: key('nvbhTongHop', date),
    queryFn: () => getNvbhTongHop(null, null, null, date),
  });
}

export function useSpTrongTam(selectedMonth) {
  const date = dateFromMonth(selectedMonth);
  return useQuery({
    queryKey: key('spTrongTam', date, '1727'),
    queryFn: () => getSpTrongTam(null, null, null, date, '1727'),
  });
}

export function useCanhBao(selectedMonth) {
  const date = dateFromMonth(selectedMonth);
  return useQuery({
    queryKey: key('canhBao', date),
    queryFn: () => getCanhBao(null, null, null, date),
    select: (r) => (Array.isArray(r) ? r : []),
  });
}

export function useTopNpp(selectedMonth) {
  const date = dateFromMonth(selectedMonth);
  return useQuery({
    queryKey: key('topNpp', date, '8'),
    queryFn: () => getTongQuanTopNpp(null, null, null, date, '8'),
    // Giữ nguyên số gốc từ API (không làm tròn / chia đơn vị); rỗng → null (empty state)
    select: (topNpp) =>
      Array.isArray(topNpp) && topNpp.length > 0
        ? topNpp.map((item) => ({ name: item.name, actual: item.actual, target: item.target, pct: item.pct }))
        : null,
  });
}

export function useTongQuanNganhHang(selectedMonth) {
  const date = dateFromMonth(selectedMonth);
  return useQuery({
    queryKey: key('tongQuanNganhHang', date),
    queryFn: () => getTongQuanNganhHang(null, null, null, date),
    // Trả THÔ (mảng {name,pct,actual,target}) — map màu + sort ở Dashboard useMemo (cần categoryData palette).
  });
}

// ————————————————————————————————————————————————
// Nhóm lazy theo tab (chỉ fetch khi tab mở qua `enabled`)
// ————————————————————————————————————————————————

/** Tab Xu hướng: get_xuhuong_year (1 call) + get_xuhuong_month theo 4 mốc quý rồi gộp. */
export function useTrend(selectedYear, enabled) {
  return useQuery({
    enabled,
    queryKey: key('trend', selectedYear),
    queryFn: async () => {
      const quarterAnchors = [3, 6, 9, 12].map((m) => `1/${m}/${selectedYear}`);
      const [quarterly, ...monthlyChunks] = await Promise.all([
        getXuhuongYear(null, null, null, `1/1/${selectedYear}`),
        ...quarterAnchors.map((d) => getXuhuongMonth(null, null, null, d)),
      ]);
      // Gộp các chunk theo sortKey (số tháng), giữ row đầu nếu trùng
      const merged = new Map();
      for (const chunk of monthlyChunks) {
        for (const row of chunk || []) {
          if (row && row.sortKey && !merged.has(row.sortKey)) merged.set(row.sortKey, row);
        }
      }
      const monthly = Array.from(merged.values()).sort((a, b) => a.sortKey - b.sortKey);
      return {
        quarterly: Array.isArray(quarterly) && quarterly.length > 0 ? quarterly : null,
        monthly: monthly.length > 0 ? monthly : null,
      };
    },
  });
}

/** Tab Quản lý: danh sách ASM (get_quanly p5=2). */
export function useQuanLyAsm(selectedMonth, enabled) {
  const date = dateFromMonth(selectedMonth);
  return useQuery({
    enabled,
    queryKey: key('quanLy', 'asm', date),
    queryFn: () => getQuanLy(null, null, null, date, '2'),
    select: (r) => (Array.isArray(r) ? r : []),
  });
}

/**
 * Danh sách GS (get_quanly p5=3, p6=asmCode).
 * - Mặc định: chỉ fetch khi đã bấm chọn ASM (p6 = mã ASM).
 * - autoLoadWithoutAsm (role GS — chart ASM bị ẩn): fetch ngay với p6 rỗng,
 *   backend tự scope theo user đăng nhập và trả về GS của chính user đó.
 */
export function useQuanLyGs(selectedMonth, asmCode, autoLoadWithoutAsm = false) {
  const date = dateFromMonth(selectedMonth);
  return useQuery({
    enabled: !!asmCode || autoLoadWithoutAsm,
    queryKey: key('quanLy', 'gs', date, asmCode ?? ''),
    queryFn: () => getQuanLy(null, null, null, date, '3', asmCode ?? ''),
    // Bỏ dòng tổng hợp (API trả MANV/TENNV rỗng)
    select: (list) =>
      (Array.isArray(list) ? list : []).filter(
        (row) => row?.code && row?.name && !String(row.code).startsWith('__total')
      ),
  });
}

/** Bấm GS → danh sách NVBH (get_quanly_nv). Chỉ fetch khi đã chọn GS. */
export function useQuanLyNv(selectedMonth, gsCode) {
  const date = dateFromMonth(selectedMonth);
  return useQuery({
    enabled: !!gsCode,
    queryKey: key('quanLyNv', date, gsCode),
    queryFn: () => getQuanLyNv(null, null, null, date, gsCode),
    select: (r) => (Array.isArray(r) ? r : []),
  });
}

/**
 * Tab Ngành hàng: cơ cấu ngành hàng gộp nhiều tháng (get_tongquan_nganhhang_npp mỗi tháng).
 * Trả THÔ mảng-kết-quả-theo-tháng — lọc theo node cây + gộp/tính tỷ trọng ở Dashboard useMemo
 * (đổi node cây KHÔNG cần gọi lại API, chỉ lọc lại phía client).
 */
export function useProductsCategoryRaw(productsMonths, enabled) {
  const keys = (Array.isArray(productsMonths) ? productsMonths : []).filter(Boolean);
  return useQuery({
    enabled: enabled && keys.length > 0,
    queryKey: key('nganhHangNpp', [...keys].sort().join('|')),
    queryFn: () =>
      Promise.all(
        keys.map((k) => {
          const [m, y] = k.split('/');
          const date = `1/${String(parseInt(m, 10))}/${parseInt(y, 10)}`;
          return getTongQuanNganhHangNpp(null, null, null, date);
        })
      ),
  });
}

// ————————————————————————————————————————————————
// KPI Sell-in/out đa tháng (SellInOutKpiPanel)
// ————————————————————————————————————————————————

/** get_tongquan_ds cho từng tháng đã chọn (+ shopCode). Trả THÔ mảng rows — gộp ở component. */
export function useSellInOutMain(monthKeys, shopCode) {
  const keys = (Array.isArray(monthKeys) ? monthKeys : []).filter(Boolean);
  return useQuery({
    enabled: keys.length > 0,
    queryKey: key('tongQuanDs', [...keys].sort().join('|'), shopCode || ''),
    queryFn: () =>
      Promise.all(
        keys.map((k) => {
          const [month, year] = k.split('/');
          const date = `1/${parseInt(month, 10)}/${parseInt(year, 10)}`;
          return getTongQuanDs(null, null, null, date, shopCode || '');
        })
      ),
    select: (rows) => (Array.isArray(rows) ? rows.filter(Boolean) : []),
  });
}

// ————————————————————————————————————————————————
// Tab Báo cáo lũy tiến / Độ phủ / cây đơn vị (fetch 1 lần, không theo tháng)
// ————————————————————————————————————————————————

/** 4 bảng lũy tiến Sell-out (khu vực/ngành × doanh số/tăng trưởng). */
export function useLuytienTables(enabled = true) {
  return useQuery({
    enabled,
    queryKey: key('luytien', 'tables'),
    queryFn: async () => {
      const [dsRows, ttRows, dsNganhRows, ttNganhRows] = await Promise.all([
        getLuytienDs(),
        getLuytienTangtruong(),
        getLuytienDsNganhhang(),
        getLuytienTangtruongNganhhang(),
      ]);
      return { dsRows, ttRows, dsNganhRows, ttNganhRows };
    },
  });
}

/** 4 bảng Độ phủ khách hàng. */
export function useCoverageTables(enabled = true) {
  return useQuery({
    enabled,
    queryKey: key('coverage', 'tables'),
    queryFn: async () => {
      const [regionMonthly, regionCumulative, categoryMonthly, categoryCumulative] = await Promise.all([
        getDoPhuThang(),
        getDoPhuLuyke(),
        getNganhHangThang(),
        getNganhHangLuyke(),
      ]);
      return { regionMonthly, regionCumulative, categoryMonthly, categoryCumulative };
    },
  });
}

// ————————————————————————————————————————————————
// Chi tiết cảnh báo (fetch-on-click) — dùng qua queryClient.fetchQuery trong handler.
// Trả {queryKey, queryFn} để tận dụng cache như useQuery mà vẫn giữ luồng imperative
// (bấm 1 cảnh báo → gọi tuần tự detailAll rồi detailNpp/Nv → dựng dữ liệu modal).
// ————————————————————————————————————————————————

export const canhBaoDetailAllOptions = (selectedMonth, status, maCode) => {
  const date = dateFromMonth(selectedMonth);
  return {
    queryKey: key('canhBaoDetailAll', date, status, maCode),
    queryFn: () => getCanhBaoDetailAll(null, null, null, date, status, maCode),
  };
};

export const canhBaoDetailNppOptions = (selectedMonth, status, maCode) => {
  const date = dateFromMonth(selectedMonth);
  return {
    queryKey: key('canhBaoDetailNpp', date, status, maCode),
    queryFn: () => getCanhBaoDetailNpp(null, null, null, date, status, maCode),
  };
};

export const canhBaoDetailNvOptions = (selectedMonth, status, maCode) => {
  const date = dateFromMonth(selectedMonth);
  return {
    queryKey: key('canhBaoDetailNv', date, status, maCode),
    queryFn: () => getCanhBaoDetailNv(null, null, null, date, status, maCode),
  };
};

/** Cây đơn vị (tree_shop_list) — ShopTreeSelect. */
export function useTreeShopList(enabled = true) {
  return useQuery({
    enabled,
    queryKey: key('treeShopList'),
    queryFn: () => getTreeShopList(),
    select: (list) => (Array.isArray(list) ? list : []),
  });
}
