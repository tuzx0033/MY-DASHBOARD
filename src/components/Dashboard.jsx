import { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import {  Package,
  Activity, Layers, 
  Crown, 
  ChevronRight, TrendingUp, AlertOctagon,
  LayoutGrid, Zap, Calendar, 
  Table2,
  // Icon cho nút menu mobile
  Menu, X,} from 'lucide-react';
import {  categoryData, } from '../data/constants.js';
import {  normalizeAchievementPercent,
  normalizePhoneForTel,
  resolveExecutiveRemainingDays,} from '../utils/helpers.js';
import { computeNvbhPerformanceSummary, getUserRole } from '../services/api.js';
import { useQueryClient } from '@tanstack/react-query';
import {
  useTargetMonth, useTargetDays, useTargetNpp, useTargetMain, useTargetNv,
  useNvbhDetail, useNvbhTongHop, useSpTrongTam, useCanhBao, useTopNpp,
  useTongQuanNganhHang, useTrend, useQuanLyAsm, useQuanLyGs, useQuanLyNv,
  useProductsCategoryRaw,
  canhBaoDetailAllOptions, canhBaoDetailNppOptions, canhBaoDetailNvOptions,
} from '../hooks/dmsQueries.js';
import { DrillDownModal } from './DrillDownModal.jsx';
import ExecutiveTab from './tabs/ExecutiveTab.jsx';
import SharedKpiPanel from './tabs/SharedKpiPanel.jsx';

// Các tab ngoài mặc định: lazy — code chỉ tải khi mở tab lần đầu (giảm bundle ban đầu).
// ExecutiveTab + SharedKpiPanel giữ static vì render ngay từ lần load đầu tiên.
const SellOutReportsTab = lazy(() => import('./SellOutReportsTab.jsx'));
const CoverageReportTab = lazy(() => import('./CoverageReportTab.jsx'));
const StaffMatrixTab = lazy(() => import('./tabs/StaffMatrixTab.jsx'));
const AlertsTab = lazy(() => import('./tabs/AlertsTab.jsx'));
const OverviewTab = lazy(() => import('./tabs/OverviewTab.jsx'));
const TrendTab = lazy(() => import('./tabs/TrendTab.jsx'));
const LeadershipTab = lazy(() => import('./tabs/LeadershipTab.jsx'));
const ProductsTab = lazy(() => import('./tabs/ProductsTab.jsx'));

/** Fallback khi chunk tab đang tải (thường chỉ thoáng qua lần mở đầu tiên) */
function TabLoadingFallback() {
  return (
    <div className="flex items-center justify-center py-20 text-slate-400 text-sm">
      <span className="inline-block w-5 h-5 mr-3 rounded-full border-2 border-slate-300 border-t-indigo-500 animate-spin" aria-hidden />
      Đang tải…
    </div>
  );
}
import { DashboardContext } from './dashboard/DashboardContext.js';
import {
  DatePickerPopperContainer,
} from './dashboard/chartHelpers.jsx';
import {
  CHART_NUMBER_LOCALE,
} from './dashboard/chartFormat.js';


// Palette dự phòng cho ngành hàng không có màu trong categoryData
const CATEGORY_FALLBACK_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'];

export default function Dashboard() {
  /** Sync chiều cao panel "Nhân Sự Yếu Kém" (phải) bằng cột NPP điểm nóng (trái) ở breakpoint lg+ */
  const [hotspotLeftHeight, setHotspotLeftHeight] = useState(null);
  const hotspotLeftObsRef = useRef(null);
  // Callback ref: gắn ResizeObserver ngay khi node mount (bất kể thời điểm —
  // sau khi data load, đổi tab, đổi breakpoint), nên cột phải dài/ngắn theo cột
  // trái real-time mà KHÔNG cần reload trang. observe() tự fire 1 lần lúc gắn để
  // lấy chiều cao hiện tại, và fire lại mỗi khi nội dung cột trái đổi.
  const hotspotLeftRef = useCallback((node) => {
    if (hotspotLeftObsRef.current) {
      hotspotLeftObsRef.current.disconnect();
      hotspotLeftObsRef.current = null;
    }
    if (node && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(([entry]) => {
        setHotspotLeftHeight(Math.round(entry.contentRect.height));
      });
      ro.observe(node);
      hotspotLeftObsRef.current = ro;
    }
  }, []);
  const [isLgUp, setIsLgUp] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false
  );
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e) => setIsLgUp(e.matches);
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else mq.removeListener(onChange);
    };
  }, []);
  // Tháng/năm bộ lọc header (MM/yyyy) — phải khai báo TRƯỚC helper/API dùng selectedMonth (tránh binding sai thứ tự).
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  });
  const selectedYear = parseInt(selectedMonth.split('/')[1], 10) || new Date().getFullYear();

  /** Tab Báo cáo lũy tiến: chọn nhiều tháng Sell-in/out — giữ khi đổi tab */
  const [sellInOutMonths, setSellInOutMonths] = useState(() => {
    const now = new Date();
    return [`${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`];
  });

  /** Tab Ngành hàng: chọn nhiều tháng (giống Báo cáo lũy tiến) — giữ khi đổi tab */
  const [productsMonths, setProductsMonths] = useState(() => {
    const now = new Date();
    return [`${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`];
  });
  /** Node cây đơn vị đang chọn (tree_shop_list): null = tất cả. { shopCode, label, descendantCodes:Set } */
  const [selectedShopNode, setSelectedShopNode] = useState(null);
  /** Tab đang xem — điều khiển lazy fetch (query `enabled`) cho tab Xu hướng/Quản lý/Ngành hàng. */
  const [activeTab, setActiveTab] = useState('executive');

  // Drilldown Quản lý: ASM/GS đang chọn (state UI). ASM chọn → nạp GS; GS chọn → nạp NVBH.
  // Reset khi đổi tháng được xử lý ngay trong onChange của DatePicker (event-driven,
  // tránh setState trong effect gây cascading render).
  const [selectedQuanLyAsm, setSelectedQuanLyAsm] = useState(null);
  const [selectedQuanLyGs, setSelectedQuanLyGs] = useState(null);

  const queryClient = useQueryClient();

  // ——— DMS queries (thay cho các useEffect fetch thủ công + cờ cancelled) ———
  // Nhóm KPI theo tháng: luôn bật (Executive + SharedKpiPanel cần ngay).
  const monthQ = useTargetMonth(selectedMonth);
  const daysQ = useTargetDays(selectedMonth);
  const nppQ = useTargetNpp(selectedMonth);
  const mainQ = useTargetMain(selectedMonth);
  const nvQ = useTargetNv(selectedMonth);
  const detailQ = useNvbhDetail(selectedMonth);
  const summaryQ = useNvbhTongHop(selectedMonth);
  const spQ = useSpTrongTam(selectedMonth);
  const canhBaoQ = useCanhBao(selectedMonth);
  const topNppQ = useTopNpp(selectedMonth);
  const categoryRawQ = useTongQuanNganhHang(selectedMonth);
  // Nhóm lazy theo tab: chỉ gọi khi tab mở.
  const trendQ = useTrend(selectedYear, activeTab === 'trend');
  // Role GS: chart ASM bị ẩn → không fetch ASM; GS list auto-load với p6 rỗng
  // (backend scope theo user đăng nhập).
  const isGsRole = getUserRole() === 'GS';
  const asmQ = useQuanLyAsm(selectedMonth, activeTab === 'leadership' && !isGsRole);
  const gsQ = useQuanLyGs(
    selectedMonth,
    selectedQuanLyAsm?.code,
    isGsRole && activeTab === 'leadership'
  );
  const nvDrillQ = useQuanLyNv(selectedMonth, selectedQuanLyGs?.code);
  const productsRawQ = useProductsCategoryRaw(productsMonths, activeTab === 'products');

  // ——— Dữ liệu suy ra từ query (giữ tên biến cũ để render/tab không đổi) ———
  const monthlyTargetApi = monthQ.data?.target ?? null;
  const monthlyActualApi = monthQ.data?.actual ?? null;
  const gapApi = monthQ.data?.gap ?? null;
  const percentageApi = monthQ.data?.percentage ?? null;
  const pendingApprovalApi = monthQ.data?.pendingApproval ?? null;

  // get_targer_days đôi khi trả CONLAINGAY theo tháng hệ thống → chỉnh theo lịch tháng đang xem.
  const remainingDaysApi = useMemo(
    () => (daysQ.data ? resolveExecutiveRemainingDays(selectedMonth, daysQ.data.remainingDays) : null),
    [selectedMonth, daysQ.data]
  );
  const targetPerDayApi = daysQ.data?.targetPerDay ?? null;
  const shopCountApi = daysQ.data?.shopCount ?? null;
  const staffCountApi = daysQ.data?.staffCount ?? null;

  const nppListApi = useMemo(() => nppQ.data ?? [], [nppQ.data]);
  const mainTargetApi = mainQ.data ?? null;
  const staffListApi = useMemo(() => nvQ.data ?? [], [nvQ.data]);
  const staffDetailApi = useMemo(() => detailQ.data ?? [], [detailQ.data]);
  const staffSummaryApi = summaryQ.data ?? null;
  const productTrendApi = spQ.data ?? null;
  const canhBaoListApi = canhBaoQ.data ?? [];
  const topNppApi = topNppQ.data ?? null;
  const trendQuarterlyApi = trendQ.data?.quarterly ?? null;
  const trendMonthlyApi = trendQ.data?.monthly ?? null;

  // Lỗi hiển thị ở Executive: lỗi đầu tiên trong các query KPI chính.
  const targetApiError =
    (monthQ.error || daysQ.error || nppQ.error || mainQ.error || nvQ.error ||
      detailQ.error || summaryQ.error || spQ.error || canhBaoQ.error || topNppQ.error ||
      categoryRawQ.error)?.message || null;

  // Cơ cấu ngành hàng (doughnut tab Tổng quan): map màu palette + sort. (get_tongquan_nganhhang)
  const categoryApi = useMemo(() => {
    const cate = categoryRawQ.data;
    if (!Array.isArray(cate) || cate.length === 0) return null;
    return cate
      .map((apiItem, idx) => {
        const fromMock = categoryData.find((cat) => cat.name === apiItem.name);
        const color = fromMock?.color ?? CATEGORY_FALLBACK_COLORS[idx % CATEGORY_FALLBACK_COLORS.length];
        return { name: apiItem.name, percent: apiItem.pct, actual: apiItem.actual, target: apiItem.target, color };
      })
      .sort((a, b) => (Number(b.percent) || 0) - (Number(a.percent) || 0));
  }, [categoryRawQ.data]);

  // Tab Ngành hàng: gộp nhiều tháng + lọc theo node cây đơn vị (đổi node KHÔNG gọi lại API — lọc client).
  const categoryProductsApi = useMemo(() => {
    const results = productsRawQ.data;
    if (!Array.isArray(results)) return null;
    const shopFilterCodes = selectedShopNode?.descendantCodes || null;
    const byName = new Map();
    results.forEach((arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach((item) => {
        if (shopFilterCodes && !shopFilterCodes.has(item.npp)) return;
        const prev = byName.get(item.name) || { name: item.name, actual: 0, target: 0 };
        byName.set(item.name, {
          name: item.name,
          actual: prev.actual + (Number(item.actual) || 0),
          target: prev.target + (Number(item.target) || 0),
        });
      });
    });
    const merged = Array.from(byName.values());
    const totalActual = merged.reduce((sum, row) => sum + (Number(row.actual) || 0), 0);
    const mapped = merged
      .map((row, idx) => {
        const fromMock = categoryData.find((cat) => cat.name === row.name);
        const color = fromMock?.color ?? CATEGORY_FALLBACK_COLORS[idx % CATEGORY_FALLBACK_COLORS.length];
        const percent = totalActual > 0 ? (row.actual / totalActual) * 100 : 0;
        return { name: row.name, percent: Math.round(percent * 10) / 10, actual: row.actual, target: row.target, color };
      })
      .sort((a, b) => (Number(b.percent) || 0) - (Number(a.percent) || 0));
    return mapped.length > 0 ? mapped : null;
  }, [productsRawQ.data, selectedShopNode]);

  // Drilldown Quản lý — dựng lại đúng shape LeadershipTab đang đọc từ query state.
  const quanLyAsmList = asmQ.data ?? [];
  const quanLyGsList = gsQ.data ?? [];
  const quanLyGsLoading = (!!selectedQuanLyAsm || isGsRole) && gsQ.isFetching;
  const quanLyNvPanel = selectedQuanLyGs
    ? {
        qlName: selectedQuanLyGs.name,
        qlCode: selectedQuanLyGs.code,
        loading: nvDrillQ.isFetching,
        nvList: nvDrillQ.data ?? [],
      }
    : null;

  // Chỉ dùng dữ liệu từ API, không dùng dữ liệu mẫu
  // Nếu không có dữ liệu từ API, hiển thị empty state
  const nppListToRender = useMemo(() => nppListApi || [], [nppListApi]);
  /** Chỉ giữ NVBH có chỉ tiêu sell (targetRaw) > 0 — ĐỒNG BỘ với get_nvbh_tonghop ("NV có chỉ tiêu > 0").
   *  Dùng chung cho ma trận Scatter + bảng Chi tiết Hồ sơ NVBH + thẻ tổng → 3 chỗ luôn khớp số.
   *  Cũ: test /[1-9]/ trên chuỗi hiển thị (triệu, đã toFixed(1)) → NV chỉ tiêu nhỏ (<50k) bị làm tròn
   *  thành "0.0" rồi rớt khỏi bảng, khiến bảng/scatter đếm HỤT so với thẻ tổng 241. */
  const staffDetailListToRender = useMemo(() => {
    return (Array.isArray(staffDetailApi) ? staffDetailApi : []).filter(
      (s) => (Number(s.targetRaw) || 0) > 0
    );
  }, [staffDetailApi]);

  /** Thẻ Excellent / Warning / Critical: ưu tiên get_nvbh_tonghop (đủ totalWithTarget); không thì tính từ get_nvbh_detail (targetRaw &gt; 0). */
  const nvbhPerformanceSummary = useMemo(() => {
    if (
      staffSummaryApi &&
      typeof staffSummaryApi.totalWithTarget === 'number' &&
      staffSummaryApi.totalWithTarget > 0
    ) {
      return staffSummaryApi;
    }
    return computeNvbhPerformanceSummary(staffDetailListToRender);
  }, [staffSummaryApi, staffDetailListToRender]);

  /** Scatter NVBH: trục X = % đạt chuẩn hoá 0–100 (khớp ngưỡng 50% / 90% và màu điểm). */
  const staffScatterData = useMemo(
    () =>
      staffDetailListToRender.map((s) => ({
        ...s,
        progressPct: normalizeAchievementPercent(s.progress),
        salesNum: parseFloat(String(s.sales ?? '').replace(',', '.')) || 0,
      })),
    [staffDetailListToRender]
  );

  /** 4 nhóm NPP điểm nóng — filter ĐỘC LẬP, KHÔNG dedup overlap (user decision):
   *  - Khẩn cấp     : DS thấp (<70%) + Tồn kho thấp (<15 ngày)
   *  - Hiệu suất thấp: DS thấp (<70%) + Tồn kho cao (>45 ngày)
   *  - Nguy cơ cạn  : Tồn kho thấp (<15 ngày)
   *  - DS thấp     : DS thấp (<70%)
   *  NPP có thể xuất hiện ở nhiều nhóm cùng lúc nếu thỏa nhiều điều kiện. */
  const nppGroups = useMemo(() => {
    const list = nppListToRender || [];
    const isDsLow = (n) => (n.progress || 0) < 70;
    const isStockLow = (n) => typeof n.stock === 'number' && n.stock > 0 && n.stock < 15;
    const isStockHigh = (n) => typeof n.stock === 'number' && n.stock > 45;
    return {
      urgent: list.filter((n) => isDsLow(n) && isStockLow(n)),
      lowPerf: list.filter((n) => isDsLow(n) && isStockHigh(n)),
      stockRisk: list.filter((n) => isStockLow(n)),
      lowDs: list.filter((n) => isDsLow(n)),
    };
  }, [nppListToRender]);

  const [modalData, setModalData] = useState(null);
  const [modalType, setModalType] = useState('');
  const [trendView, setTrendView] = useState('Quarter');

  /** Pad trendMonthlyApi đủ tháng tới hiện tại (vd hôm nay T05 → T01..T05).
   *  API chỉ trả tháng có data → trục X hiện thiếu. Bổ sung sellIn/sellOut=0 cho tháng trống.
   */
  const trendMonthlyPadded = useMemo(() => {
    if (!Array.isArray(trendMonthlyApi) || trendMonthlyApi.length === 0) return trendMonthlyApi;
    const [, yearStr] = selectedMonth.split('/');
    const year = parseInt(yearStr, 10) || new Date().getFullYear();
    const now = new Date();
    const upTo = year === now.getFullYear()
      ? now.getMonth() + 1                   // năm hiện tại: tới tháng hiện tại
      : year < now.getFullYear() ? 12 : 1;   // năm cũ: full 12 tháng; năm tương lai: ít nhất 1
    const byMonth = new Map(trendMonthlyApi.map((r) => [r.sortKey || parseInt((r.name || '').replace(/^(?:T|Tháng\s*)0?/, ''), 10), r]));
    const out = [];
    for (let m = 1; m <= upTo; m++) {
      out.push(byMonth.get(m) || { name: `Tháng ${String(m).padStart(2, '0')}`, sortKey: m, sellIn: 0, sellOut: 0 });
    }
    return out;
  }, [trendMonthlyApi, selectedMonth]);
  // Trạng thái mở/đóng sidebar cho giao diện "application"/màn hình nhỏ
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  // Trạng thái thu gọn sidebar (desktop): mặc định đóng để giao diện gọn hơn
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  // Phóng to từng block để xem riêng (focus mode)
  const [expandedPanel, setExpandedPanel] = useState(null);
  // Cơ cấu ngành hàng: hiển thị tất cả tag (không còn "Xem thêm")
  // const [categoryLegendExpanded, setCategoryLegendExpanded] = useState(false);
  // const CATEGORY_LEGEND_VISIBLE = 4;

  /** get_targer_nv không trả SĐT, target/sales raw → ghép từ get_nvbh_detail bằng (name+supCode).
   *  Tạm thời BỎ filter XOR — hiển thị TẤT CẢ NV yếu kém từ get_targer_nv.
   *  (User decision: chờ backend bổ sung target/sales raw vào get_targer_nv để filter chính xác sau.) */
  const staffListToRender = useMemo(() => {
    const detailByKey = new Map();
    const phoneByKey = new Map();
    for (const d of staffDetailApi || []) {
      const key = `${(d.name || '').trim().toUpperCase()}__${(d.supCode || '').trim()}`;
      if (!detailByKey.has(key)) detailByKey.set(key, d);
      const tel = normalizePhoneForTel(d.phone);
      if (tel) phoneByKey.set(key, tel);
    }
    const supPhoneByName = new Map();
    for (const n of nppListApi || []) {
      const tel = normalizePhoneForTel(n.ownerPhone);
      if (tel && n.owner) supPhoneByName.set(n.owner.trim().toUpperCase(), tel);
    }
    return (staffListApi || []).map((s) => {
      const key = `${(s.name || '').trim().toUpperCase()}__${(s.supCode || '').trim()}`;
      const detail = detailByKey.get(key);
      return {
        ...s,
        phone: normalizePhoneForTel(s.phone) || phoneByKey.get(key) || '',
        supPhone: normalizePhoneForTel(s.supPhone) || supPhoneByName.get((s.supName || '').trim().toUpperCase()) || '',
        targetRaw: detail?.targetRaw ?? 0,
        salesRaw: detail?.salesRaw ?? 0,
      };
    });
  }, [staffListApi, staffDetailApi, nppListApi]);

  const openPanelFocus = (panelKey) => setExpandedPanel(panelKey);
  const closePanelFocus = () => setExpandedPanel(null);

  const handleBarClick = (data, type) => {
    // Logic cũ: chỉ dùng activePayload từ BarChart (trên một số thiết bị click không có activePayload nên không drill-down được)
    // if (!data || !data.activePayload) return;
    // const payload = data.activePayload[0].payload;

    // Logic mới: hỗ trợ cả sự kiện từ BarChart (activePayload) và Bar (payload trực tiếp)
    let payload = null;
    if (data?.activePayload?.[0]?.payload) {
      payload = data.activePayload[0].payload;
    } else if (data?.payload) {
      payload = data.payload;
    }

    if (!payload) return;
    // Chart hierarchy RSM/ASM cũ đã bỏ khi tách tab — giờ chỉ còn drill-down NPP/SUP mở modal
    if (type === 'SUP' || type === 'NPP') { setModalData(payload); setModalType(type); }
  };

  /** Ẩn cảnh báo ASO thấp 0% — không có ý nghĩa hiển thị trên tab Cảnh báo */
  const isHiddenAsoThapZero = (item) => {
    const str = (item.strStatus || '').toLowerCase();
    const isAsoThap = str.includes('aso thấp') || str.includes('aso thap');
    const pct = Number(item.phanTram) || 0;
    return isAsoThap && pct === 0;
  };

  const canhBaoListVisible = canhBaoListApi.filter((item) => !isHiddenAsoThapZero(item));

  // Map API cảnh báo sang format card cũ (type, level, message, id, data, category)
  const alertsForCards = canhBaoListVisible.map((item) => {
    const str = item.strStatus || '';
    let type = 'staff';
    if (str.includes('Tồn kho cao')) type = 'inventory';
    else if (str.includes('Doanh số thấp')) type = 'sales';
    else if (str.includes('ASO thấp')) type = 'staff';
    return {
      type,
      level: (item.phanTram || 0) >= 50 ? 'critical' : 'warning',
      message: `${item.tenNpp || item.maCode} - ${str} (${item.phanTram}%)`,
      id: item.dienThoai || '',
      data: item,
      category: str,
    };
  });

  // Desktop (≥1024px): sidebar luôn hiện trong layout. Mobile: drawer ẩn, chỉ mở khi bấm menu.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const syncSidebarForViewport = () => {
      setIsSidebarOpen(mq.matches);
    };

    syncSidebarForViewport();
    mq.addEventListener('change', syncSidebarForViewport);

    return () => {
      mq.removeEventListener('change', syncSidebarForViewport);
    };
  }, []);

  const closeMobileSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsSidebarOpen(false);
    }
  };

  const navBtnClass = (tabKey, activeClasses, idleClasses = 'text-slate-500 hover:bg-slate-50 active:bg-slate-100') =>
    `w-full flex items-center rounded-xl transition-colors text-[15px] sm:text-sm font-medium max-lg:gap-3 max-lg:px-4 max-lg:py-3.5 max-lg:justify-start max-lg:min-h-12 ${
      isSidebarCollapsed ? 'lg:justify-center lg:px-2 lg:py-3' : 'gap-3 px-4 py-3'
    } ${activeTab === tabKey ? activeClasses : idleClasses}`;

  const navLabelClass = isSidebarCollapsed ? 'lg:hidden' : '';

  // Format giá trị triệu đồng với 1 số thập phân (vd 1,234.5)
  const formatMillion1Decimal = (value) => {
    const v = Number(value) || 0;
    return v.toLocaleString(CHART_NUMBER_LOCALE, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  };

  // Recharts 3: ComposedChart onClick truyền {activeLabel, activeIndex, ...} (không có payload)
  // → resolve row qua name (activeLabel) hoặc index.
  const resolveBarRow = (event, list) => {
    if (!event || !Array.isArray(list)) return null;
    if (event.code) return event;                             // đã là row
    if (event.payload?.code) return event.payload;            // cũ
    if (event.activePayload?.[0]?.payload) return event.activePayload[0].payload;
    if (event.activeLabel) return list.find((r) => r.name === event.activeLabel) || null;
    if (typeof event.activeIndex === 'number') return list[event.activeIndex] || null;
    return null;
  };

  // Bấm ASM → chọn ASM; query useQuanLyGs tự nạp GS theo asm.code (p5=3, p6=asm.code).
  const handleAsmQuanLyClick = (barEvent) => {
    const asm = resolveBarRow(barEvent, quanLyAsmList);
    if (!asm?.code) return;
    setSelectedQuanLyAsm(asm);
    setSelectedQuanLyGs(null); // đổi ASM → đóng panel NVBH
  };

  // Bấm GS → chọn GS; query useQuanLyNv tự nạp danh sách NVBH (get_quanly_nv).
  const handleGsQuanLyClick = (barEvent) => {
    const gs = resolveBarRow(barEvent, quanLyGsList);
    if (!gs?.code) return;
    setSelectedQuanLyGs(gs);
  };

  // LeadershipTab đóng panel NVBH bằng setQuanLyNvPanel(null) → bỏ chọn GS (giữ contract cũ).
  const setQuanLyNvPanel = (val) => { if (!val) setSelectedQuanLyGs(null); };

  const handleAlertDetailClick = async (alert) => {
    const status = alert.data?.status;
    const maCode = alert.data?.maCode || '';
    const isNppAlert = status === 1 || status === 3; // NPP Tồn kho cao (1), NPP Doanh số thấp (3)
    const isNvAlert = status === 4 || status === 5;  // NVBH ASO thấp (4), NVBH Doanh số thấp (5)

    // Cảnh báo trong chi tiết (get_canhbao_detail_all) – dùng cho cả NPP và NVBH.
    // Dùng queryClient.fetchQuery: có cache/dedupe mà vẫn giữ luồng tuần tự khi bấm cảnh báo.
    let detailAlerts = [];
    try {
      const list = await queryClient.fetchQuery(canhBaoDetailAllOptions(selectedMonth, status, maCode));
      detailAlerts = Array.isArray(list) ? list : [];
    } catch {
      // Cảnh báo chi tiết là phụ trợ — lỗi thì bỏ qua, modal vẫn mở với dữ liệu chính
    }

    if (isNppAlert && maCode) {
      try {
        const detail = await queryClient.fetchQuery(canhBaoDetailNppOptions(selectedMonth, status, maCode));
        if (detail) {
          setModalData({
            name: detail.tennpp || maCode,
            target: detail.chitieu / 1e6,
            actual: detail.thuchien / 1e6,
            sales: detail.thuchien / 1e6,
            progress: detail.phantram,
            phone: detail.dienthoainpp || alert.data?.dienThoai,
            stockVal: detail.giatriton / 1e6,
            stockDays: detail.songay,
            issue: detail.canhbao,
            detailAlerts,
          });
          setModalType('NPP');
          return;
        }
      } catch (e) {
        console.error('Lỗi lấy chi tiết cảnh báo NPP:', e);
      }
    }

    if (isNvAlert && maCode) {
      try {
        const detail = await queryClient.fetchQuery(canhBaoDetailNvOptions(selectedMonth, status, maCode));
        if (detail) {
          setModalData({
            name: detail.tennhanvien || maCode,
            target: detail.chitieu / 1e6,
            actual: detail.thuchien / 1e6,
            sales: detail.thuchien / 1e6,
            progress: detail.phantram,
            phone: detail.dienthoai || alert.data?.dienThoai,
            detailAlerts,
          });
          setModalType('Cảnh báo');
          return;
        }
      } catch (e) {
        console.error('Lỗi lấy chi tiết cảnh báo NV:', e);
      }
    }

    // Fallback: hiển thị thông tin cảnh báo cơ bản
    setModalData({
      name: alert.data?.tenNpp || alert.data?.maCode || 'Cảnh báo',
      progress: alert.data?.phanTram ?? 0,
      phone: alert.data?.dienThoai,
      target: 0,
      actual: 0,
      detailAlerts,
    });
    setModalType('Cảnh báo');
  };

  // State/handler chia sẻ cho các tab con qua Context.
  // CHỈ expose key các tab thực sự dùng (50 key) — trước đây bơm toàn bộ ~100 state/setter
  // khiến contract không rõ ràng. Thêm key mới vào đây khi tab con cần.
  const __dashCtx = {
    // KPI Điều hành (get_targer_month / get_targer_days)
    monthlyTargetApi, monthlyActualApi, gapApi, percentageApi, pendingApprovalApi,
    remainingDaysApi, targetPerDayApi, shopCountApi, staffCountApi, targetApiError,
    // KPI hàng trên + dữ liệu tab
    mainTargetApi, productTrendApi, topNppApi, categoryApi, categoryProductsApi,
    trendQuarterlyApi, trendMonthlyPadded, nppListApi, staffListApi,
    // Đội ngũ NVBH
    nvbhPerformanceSummary, staffDetailListToRender, staffListToRender, staffScatterData,
    // Tab Quản lý (ASM → GS → NVBH)
    quanLyAsmList, quanLyGsList, selectedQuanLyAsm, quanLyGsLoading, quanLyNvPanel, setQuanLyNvPanel,
    // Bộ lọc tháng / cây đơn vị / tab Ngành hàng
    selectedMonth, productsMonths, setProductsMonths, selectedShopNode, setSelectedShopNode,
    // Cảnh báo + điểm nóng
    alertsForCards, nppGroups, handleAlertDetailClick,
    // Xu hướng
    trendView, setTrendView,
    // Layout / focus mode / responsive
    hotspotLeftHeight, hotspotLeftRef, isLgUp, expandedPanel, openPanelFocus, closePanelFocus,
    // Handler chart + formatter
    handleBarClick, handleAsmQuanLyClick, handleGsQuanLyClick, formatMillion1Decimal,
  };

  return (
    <DashboardContext.Provider value={__dashCtx}>
    <div className="flex h-screen w-full bg-[#f1f5f9] font-sans text-slate-800 overflow-hidden">
      {/* Sidebar: trên desktop giữ nguyên bên trái, trên màn hình nhỏ thì trượt từ trái vào khi bấm nút menu */}
      <aside
        className={
          // mobile drawer ~80vw (max 18rem), desktop fixed width based on collapsed state.
          // Cũ: overflow-y-auto ngay trên aside → browser tự ép overflow-x: auto → nút "tab"
          //   thu gọn nằm -right-3 (chìa ra 12px) bị cắt một nửa. Giờ scroll dời xuống wrapper bên trong,
          //   aside giữ overflow-visible để nút thò ra ngoài viền vẫn hiển thị đầy đủ.
          "fixed inset-y-0 left-0 z-30 flex flex-col shrink-0 bg-white border-r border-slate-200 transition-transform duration-300 ease-out " +
          "w-[min(18rem,80vw)] max-lg:shadow-2xl " +
          (isSidebarOpen ? "max-lg:translate-x-0" : "max-lg:-translate-x-full") +
          (isSidebarCollapsed ? " lg:w-20" : " lg:w-64") +
          " lg:relative lg:translate-x-0 lg:z-20 lg:shadow-none"
        }
      >
        {/* Nút "tab" ở mép sidebar (desktop): bấm để thu gọn/mở rộng nhanh */}
        <button
          type="button"
          className="hidden lg:flex absolute -right-3 top-20 z-40 h-10 w-6 items-center justify-center rounded-r-md border border-l-0 border-slate-200 bg-white text-slate-500 shadow-sm hover:bg-slate-50"
          onClick={() => setIsSidebarCollapsed((prev) => !prev)}
          title={isSidebarCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
        >
          <ChevronRight className={`h-4 w-4 transition-transform ${isSidebarCollapsed ? '' : 'rotate-180'}`} />
        </button>

        <div className="flex flex-col flex-1 min-h-0 overflow-y-auto">
        <div className={`h-16 flex items-center border-b border-slate-100 ${isSidebarCollapsed ? 'px-3 justify-center lg:justify-between' : 'px-6 justify-between'}`}>
          <div className={`flex items-center ${isSidebarCollapsed ? 'lg:justify-center lg:w-auto' : ''}`}>
            <div className="bg-blue-600 p-1.5 rounded-lg mr-3"><Activity className="w-5 h-5 text-white" /></div>
            <span className={`font-extrabold text-lg text-slate-800 ${navLabelClass}`}>DMS BI</span>
          </div>
        </div>
        <div className="p-4 space-y-1">
          <button
            onClick={() => { setActiveTab('sell_out_reports'); closeMobileSidebar(); }}
            className={navBtnClass('sell_out_reports', 'bg-indigo-50 text-indigo-700 shadow-sm')}
            title="Báo cáo lũy tiến"
          >
            <Table2 className="w-5 h-5 shrink-0" />
            <span className={navLabelClass}>Báo cáo lũy tiến</span>
          </button>
          <button
            onClick={() => { setActiveTab('executive'); closeMobileSidebar(); }}
            className={navBtnClass('executive', 'bg-indigo-50 text-indigo-700 shadow-sm')}
            title="Điều hành (3 Phút)"
          >
            <Zap className="w-5 h-5 shrink-0" />
            <span className={navLabelClass}>Điều hành (3 Phút)</span>
          </button>
          <button
            onClick={() => { setActiveTab('staff_matrix'); closeMobileSidebar(); }}
            className={navBtnClass('staff_matrix', 'bg-indigo-50 text-indigo-700 shadow-sm')}
            title="Đội ngũ NVBH"
          >
            <LayoutGrid className="w-5 h-5 shrink-0" />
            <span className={navLabelClass}>Đội ngũ NVBH</span>
          </button>
          <button
            onClick={() => { setActiveTab('alerts'); closeMobileSidebar(); }}
            className={navBtnClass('alerts', 'bg-rose-50 text-rose-700')}
            title={`Cảnh báo (${canhBaoListVisible.length})`}
          >
            <AlertOctagon className="w-5 h-5 shrink-0" />
            <span className={navLabelClass}>Cảnh báo ({canhBaoListVisible.length})</span>
          </button>
          <button
            onClick={() => { setActiveTab('overview'); closeMobileSidebar(); }}
            className={navBtnClass('overview', 'bg-blue-50 text-blue-700')}
            title="Tổng quan"
          >
            <Layers className="w-5 h-5 shrink-0" />
            <span className={navLabelClass}>Tổng quan</span>
          </button>
          <button
            onClick={() => { setActiveTab('trend'); closeMobileSidebar(); }}
            className={navBtnClass('trend', 'bg-blue-50 text-blue-700')}
            title="Xu hướng"
          >
            <TrendingUp className="w-5 h-5 shrink-0" />
            <span className={navLabelClass}>Xu hướng</span>
          </button>
          <button
            onClick={() => { setActiveTab('leadership'); closeMobileSidebar(); }}
            className={navBtnClass('leadership', 'bg-blue-50 text-blue-700')}
            title="Quản lý"
          >
            <Crown className="w-5 h-5 shrink-0" />
            <span className={navLabelClass}>Quản lý</span>
          </button>
          <button
            onClick={() => { setActiveTab('products'); closeMobileSidebar(); }}
            className={navBtnClass('products', 'bg-blue-50 text-blue-700')}
            title="Ngành hàng"
          >
            <Package className="w-5 h-5 shrink-0" />
            <span className={navLabelClass}>Ngành hàng</span>
          </button>
          <button
            onClick={() => { setActiveTab('coverage'); closeMobileSidebar(); }}
            className={navBtnClass('coverage', 'bg-blue-50 text-blue-700')}
            title="Độ phủ"
          >
            <Layers className="w-5 h-5 shrink-0" />
            <span className={navLabelClass}>Độ phủ</span>
          </button>
        </div>
        </div>
      </aside>

      {/* Overlay tối để click ra ngoài đóng menu ở dạng application/mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-20 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      {/* Overlay cho chế độ xem riêng từng block */}
      {expandedPanel && (
        <div
          className="fixed inset-0 bg-black/45 z-40"
          onClick={closePanelFocus}
        />
      )}

      <main className="flex-1 flex flex-col min-w-0">
        <header className="min-h-14 sm:min-h-16 shrink-0 bg-white border-b border-slate-200 flex items-center gap-2 sm:gap-4 py-2 px-2 sm:px-6 lg:px-8 safe-top">
          {/* Hamburger — cực trái (chỉ mobile/tablet), tap target 44px */}
          <button
            type="button"
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 active:bg-slate-100 shadow-sm shrink-0"
            onClick={() => setIsSidebarOpen((prev) => !prev)}
            aria-label={isSidebarOpen ? 'Đóng menu' : 'Mở menu'}
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          {/* Title — co lại trên mobile, truncate khi quá hẹp; KHÔNG dùng flex-1 để DatePicker đứng ngay sát bên phải */}
          <h2 className="text-sm sm:text-lg font-bold text-slate-800 truncate min-w-0">
            <span className="hidden sm:inline">Dashboard </span>Điều hành
          </h2>
          {/* DatePicker — đặt ngay cạnh title (bỏ ml-auto để không đẩy về sát mép phải)
              Ẩn ở tab Báo cáo lũy tiến và Ngành hàng: 2 tab này có bộ chọn nhiều tháng riêng trong nội dung. */}
          {activeTab !== 'sell_out_reports' && activeTab !== 'products' && (
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 rounded-xl border-2 border-indigo-200 bg-gradient-to-r from-indigo-50 to-violet-50 px-2 sm:px-3 py-1 sm:py-2 shadow-sm">
              <Calendar className="hidden sm:inline w-5 h-5 text-indigo-600 shrink-0" aria-hidden />
              <DatePicker
                selected={(() => {
                  const [month, year] = selectedMonth.split('/');
                  return new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1);
                })()}
                onChange={(date) => {
                  if (date) {
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const year = date.getFullYear();
                    setSelectedMonth(`${month}/${year}`);
                    // Đổi tháng → bỏ chọn ASM/GS (dữ liệu tháng cũ không còn hợp lệ)
                    setSelectedQuanLyAsm(null);
                    setSelectedQuanLyGs(null);
                  }
                }}
                dateFormat="MM/yyyy"
                showMonthYearPicker
                popperContainer={DatePickerPopperContainer}
                popperClassName="react-datepicker-popper-high"
                showPopperArrow={false}
                popperPlacement="bottom-end"
                className="rounded-md outline-none"
                wrapperClassName="date-picker-wrapper-header"
                calendarClassName="date-picker-calendar"
              />
              <span className="hidden sm:inline text-xs font-bold uppercase tracking-wide text-white bg-indigo-600 border border-indigo-700 px-3 py-1.5 rounded-lg shadow-sm whitespace-nowrap">
                Tháng {selectedMonth}
              </span>
            </div>
          )}
        </header>

        <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-4 sm:space-y-6">
          <Suspense fallback={<TabLoadingFallback />}>

          {/* MÀN HÌNH ĐIỀU HÀNH 3 PHÚT (EXECUTIVE VIEW) */}
          {activeTab === 'executive' && <ExecutiveTab />}

          {/* 5 KPI dùng chung — hiển thị ở mọi tab trừ Điều hành / Báo cáo lũy tiến / Ngành hàng */}
          {activeTab !== 'executive' && activeTab !== 'sell_out_reports' && activeTab !== 'products' && <SharedKpiPanel />}

          {/* STAFF MATRIX */}
          {activeTab === 'staff_matrix' && <StaffMatrixTab />}

          {activeTab === 'sell_out_reports' && (
            <SellOutReportsTab
              sellInOutMonths={sellInOutMonths}
              onSellInOutMonthsChange={setSellInOutMonths}
            />
          )}

          {/* MÀN HÌNH CẢNH BÁO (API get_canhbao - giao diện card như cũ) */}
          {activeTab === 'alerts' && <AlertsTab />}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && <OverviewTab />}

          {/* TREND TAB */}
          {activeTab === 'trend' && <TrendTab />}

          {/* LEADERSHIP TAB — bấm ASM → GS (get_quanly); bấm GS → NVBH (get_quanly_nv) */}
          {activeTab === 'leadership' && <LeadershipTab />}


          {/* COVERAGE TAB - 4 bảng Độ phủ khách hàng (mock data, chờ API) */}
          {activeTab === 'coverage' && <CoverageReportTab />}

          {/* PRODUCTS TAB - KPI Sell-in/out chọn nhiều tháng (giống Báo cáo lũy tiến) + cơ cấu ngành hàng gộp theo các tháng đó */}
          {activeTab === 'products' && <ProductsTab />}

          </Suspense>
        </div>
      </main>

      <DrillDownModal isOpen={!!modalData} onClose={() => setModalData(null)} title={modalType} data={modalData} type={modalType} />
    </div>
    </DashboardContext.Provider>
  );
}

