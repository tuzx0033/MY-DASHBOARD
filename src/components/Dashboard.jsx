import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  Cell, Scatter, ScatterChart, ReferenceLine, ComposedChart, Line, LabelList, AreaChart, Area, Treemap
} from 'recharts';
import {
  AlertTriangle, Users, Package,
  MapPin, ShoppingCart, UserCheck,
  Activity, DollarSign, Layers, Briefcase,
  Crown, Medal,
  ChevronRight, TrendingUp, AlertOctagon,
  Filter, LayoutGrid, Zap, Target, Calendar, Flame, CheckCircle2, Inbox, Database, Lock, Maximize2,
  Table2,
  // Thêm icon cho nút menu mobile
  Menu, X, MoreHorizontal,
} from 'lucide-react';
import {
  trendDataQuarterly, trendDataMonthly, categoryData, distributorData,
  managementHierarchy, kpiData, productDailyTrend,
  CURRENT_DATE, REMAINING_DAYS, MONTHLY_TARGET, GAP, REQUIRED_DAILY, CURRENT_AVG_DAILY,
} from '../data/constants.js';
import {
  getAllStaff,
  getExecutiveState,
  formatCurrencyAxis,
  computeNiceAxisDomain,
  normalizeAchievementPercent,
  normalizePhoneForTel,
  resolveExecutiveRemainingDays,
} from '../utils/helpers.js';
import {
  getTargetMonth,
  getTargetDays,
  getTargetNpp,
  getTargetNv,
  getTargetMain,
  getNvbhDetail,
  getNvbhTongHop,
  computeNvbhPerformanceSummary,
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
} from '../services/api.js';
import { AlertBadge } from './AlertBadge.jsx';
import { CallButton } from './CallButton.jsx';
import { KPICard } from './KPICard.jsx';
import { DrillDownModal } from './DrillDownModal.jsx';
import SellOutReportsTab from './SellOutReportsTab.jsx';
import SellInOutKpiPanel from './SellInOutKpiPanel.jsx';
import ShopTreeSelect from './ShopTreeSelect.jsx';
import CoverageReportTab from './CoverageReportTab.jsx';
import ExecutiveTab from './tabs/ExecutiveTab.jsx';
import StaffMatrixTab from './tabs/StaffMatrixTab.jsx';
import AlertsTab from './tabs/AlertsTab.jsx';
import OverviewTab from './tabs/OverviewTab.jsx';
import TrendTab from './tabs/TrendTab.jsx';
import LeadershipTab from './tabs/LeadershipTab.jsx';
import ProductsTab from './tabs/ProductsTab.jsx';
import SharedKpiPanel from './tabs/SharedKpiPanel.jsx';
import { DashboardContext } from './dashboard/DashboardContext.js';
import {
  allStaffList, executiveState, NO_DATA_LABEL, CHART_NUMBER_LOCALE,
  PERF_THUC_DAT_BAR_DEFAULT, PERF_THUC_DAT_BAR_SELECTED,
  formatThucHienTrDong, formatVndShortAxis, computeNiceYAxis, sortQuanLyHighToLow,
  QuanLyBarWithDataLabel, PerformancePerfLegendContent, PerformanceComposedChart,
  QuanLyProgressBarChart, CategoryTreemapContent, formatPctThucDat, calcThucDatPct,
  resolveThucDatPct, TopNppXAxisTick, isLineCoveredByBar, isLineCoveredByPct,
  QuanLyLineDot, QuanLyLineActiveDot, TopNppLinePctLabel, estimateSvgTextWidth,
  CategoryHorizontalBarShape, TopNppComposedChart, CategoryHorizontalBarChart,
  DatePickerPopperContainer,
} from './dashboard/chartHelpers.jsx';


export default function Dashboard() {
  // State để lưu dữ liệu từ API DMS
  const [monthlyTargetApi, setMonthlyTargetApi] = useState(null);
  /** Thực đạt tháng (THUCHIEN) từ get_targer_month — cùng response với chỉ tiêu */
  const [monthlyActualApi, setMonthlyActualApi] = useState(null);
  const [gapApi, setGapApi] = useState(null);
  const [percentageApi, setPercentageApi] = useState(null);
  /** Thực hiện chưa duyệt (THCHODUYET) — PKG_TEST.get_targer_month */
  const [pendingApprovalApi, setPendingApprovalApi] = useState(null);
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
  const [remainingDaysApi, setRemainingDaysApi] = useState(null);
  const [targetPerDayApi, setTargetPerDayApi] = useState(null);
  const [shopCountApi, setShopCountApi] = useState(null);
  const [staffCountApi, setStaffCountApi] = useState(null);
  const [nppListApi, setNppListApi] = useState([]);
  const [staffListApi, setStaffListApi] = useState([]);
  const [staffDetailApi, setStaffDetailApi] = useState([]);
  const [staffSummaryApi, setStaffSummaryApi] = useState(null);
  const [targetApiError, setTargetApiError] = useState(null);
  /** KPI hàng trên (NPP / ASO / Nhân sự) từ get_targer_main — theo tháng dashboard (DatePicker Điều hành) */
  const [mainTargetApi, setMainTargetApi] = useState(null);
  const [productTrendApi, setProductTrendApi] = useState(null);
  const [canhBaoListApi, setCanhBaoListApi] = useState([]);
  const [topNppApi, setTopNppApi] = useState(null);
  const [categoryApi, setCategoryApi] = useState(null);
  const [trendQuarterlyApi, setTrendQuarterlyApi] = useState(null);
  const [trendMonthlyApi, setTrendMonthlyApi] = useState(null);

  // Tab Quản lý: ASM (p5=2) → bấm ASM → GS (p5=3) → bấm GS → NVBH (get_quanly_nv)
  const [quanLyAsmList, setQuanLyAsmList] = useState([]);
  const [quanLyGsList, setQuanLyGsList] = useState([]);
  const [selectedQuanLyAsm, setSelectedQuanLyAsm] = useState(null);
  const [quanLyGsLoading, setQuanLyGsLoading] = useState(false);
  const [quanLyNvPanel, setQuanLyNvPanel] = useState(null); // null | { qlName, qlCode, loading, nvList }

  // Tháng/năm bộ lọc header (MM/yyyy) — phải khai báo TRƯỚC helper/API dùng selectedMonth (tránh binding sai thứ tự).
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  });
  const selectedYear = parseInt(selectedMonth.split('/')[1], 10) || new Date().getFullYear();

  const getLeadershipDateForApi = () => {
    const [month] = selectedMonth.split('/');
    const monthNoZero = month.replace(/^0+/, '') || month;
    return `1/${monthNoZero}/${selectedYear}`;
  };

  /** Chỉ giữ dòng GS có mã + tên (bỏ dòng tổng hợp API trả MANV/TENNV rỗng) */
  const filterRealGsRows = (list) =>
    (Array.isArray(list) ? list : []).filter(
      (row) => row?.code && row?.name && !String(row.code).startsWith('__total')
    );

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
  /** Cơ cấu ngành hàng (tab Ngành hàng) gộp theo các tháng đã chọn ở productsMonths */
  const [categoryProductsApi, setCategoryProductsApi] = useState(null);
  /** Bộ lọc NPP cho cơ cấu ngành hàng: 'all' = tất cả; ngược lại là mã NPP (SHOP_CODE). */
  const [selectedNpp, setSelectedNpp] = useState('all');
  /** Danh sách mã NPP (gom từ get_tongquan_nganhhang PKG_TEST) để đổ dropdown. */
  const [nppOptions, setNppOptions] = useState([]);
  /** Node cây đơn vị đang chọn (tree_shop_list): null = tất cả. { shopCode, label, descendantCodes:Set } */
  const [selectedShopNode, setSelectedShopNode] = useState(null);
  /** Toàn bộ node cây (để dựng dropdown NPP theo tên trong phạm vi vùng đang chọn). */
  const [shopNodes, setShopNodes] = useState([]);
  /** Mã NPP đang chọn ở dropdown (''=tất cả NPP trong vùng). */
  const [selectedNppCode, setSelectedNppCode] = useState('');
  /** Tab đang xem — khai báo sớm để các effect lazy-load tham chiếu trong deps. */
  const [activeTab, setActiveTab] = useState('executive');

  /** Danh sách NPP (node lá) có TÊN, trong phạm vi vùng đang chọn (hoặc tất cả nếu chưa chọn vùng). */
  const nppOptionsFromTree = useMemo(() => {
    if (!shopNodes.length) return [];
    const childrenByParent = new Map();
    shopNodes.forEach((n) => {
      if (!n.parentShopId) return;
      if (!childrenByParent.has(n.parentShopId)) childrenByParent.set(n.parentShopId, []);
      childrenByParent.get(n.parentShopId).push(n);
    });
    const isLeaf = (n) => !(childrenByParent.get(n.shopId)?.length);

    let scope = shopNodes;
    if (selectedShopNode?.shopId) {
      const acc = [];
      const walk = (id) => {
        const self = shopNodes.find((n) => n.shopId === id);
        if (self) acc.push(self);
        (childrenByParent.get(id) || []).forEach((c) => walk(c.shopId));
      };
      walk(selectedShopNode.shopId);
      scope = acc;
    }
    return scope
      .filter(isLeaf)
      .map((n) => ({ code: n.shopCode, name: n.name || n.shopCode }))
      .filter((o) => o.code);
  }, [shopNodes, selectedShopNode]);

  // Gọi API DMS để lấy target tháng và target ngày
  useEffect(() => {
    const fetchData = async () => {
      try {
        setTargetApiError(null);
        setQuanLyNvPanel(null);
        setSelectedQuanLyAsm(null);
        setQuanLyGsList([]);

        // Format ngày từ selectedMonth và selectedYear: MM/yyyy → 1/M/yyyy (ngày 1 của tháng được chọn)
        const [month] = selectedMonth.split('/');
        const monthNoZero = month.replace(/^0+/, '') || month;
        const dateForApi = `1/${monthNoZero}/${selectedYear}`;

        // Gọi API target tháng - truyền null để tự động đọc shopid, staffid, role từ URL query string
        const resultMonth = await getTargetMonth(null, null, null, dateForApi);
        setMonthlyTargetApi(resultMonth.target);
        setMonthlyActualApi(resultMonth.actual);
        setGapApi(resultMonth.gap);
        setPercentageApi(resultMonth.percentage);
        setPendingApprovalApi(resultMonth.pendingApproval);

        // Gọi API target ngày - truyền null để tự động đọc shopid, staffid, role từ URL query string
        const resultDays = await getTargetDays(null, null, null, dateForApi);
        // setRemainingDaysApi(resultDays.remainingDays); // API đôi khi trả CONLAINGAY theo tháng hệ thống, không theo tháng đang xem
        setRemainingDaysApi(resolveExecutiveRemainingDays(selectedMonth, resultDays.remainingDays));
        setTargetPerDayApi(resultDays.targetPerDay);
        setShopCountApi(resultDays.shopCount);
        setStaffCountApi(resultDays.staffCount);

        // Gọi API NPP - truyền null để tự động đọc shopid, staffid, role từ URL query string
        const nppList = await getTargetNpp(null, null, null, dateForApi);
        setNppListApi(Array.isArray(nppList) ? nppList : []);

        const mainTarget = await getTargetMain(null, null, null, dateForApi);
        setMainTargetApi(mainTarget);

        // Gọi API nhân viên yếu kém - truyền null để tự động đọc shopid, staffid, role từ URL query string
        const staffList = await getTargetNv(null, null, null, dateForApi);
        setStaffListApi(Array.isArray(staffList) ? staffList : []);

        // Gọi API chi tiết NVBH (cho màn hình Đội ngũ NVBH)
        const staffDetail = await getNvbhDetail(null, null, null, dateForApi);
        setStaffDetailApi(Array.isArray(staffDetail) ? staffDetail : []);

        // Gọi API tổng hợp NVBH (Excellent/Warning/Critical)
        const staffSummary = await getNvbhTongHop(null, null, null, dateForApi);
        setStaffSummaryApi(staffSummary);

        // Gọi API Xu hướng sản phẩm trọng tâm
        const productTrend = await getSpTrongTam(null, null, null, dateForApi, "1727");
        setProductTrendApi(productTrend);

        // Gọi API Cảnh báo
        const canhBaoList = await getCanhBao(null, null, null, dateForApi);
        setCanhBaoListApi(Array.isArray(canhBaoList) ? canhBaoList : []);

        // Gọi API Top NPP (Hiệu suất NPP Top 8 trong tab Tổng quan)
        const topNpp = await getTongQuanTopNpp(null, null, null, dateForApi, '8');
        if (Array.isArray(topNpp) && topNpp.length > 0) {
          const mapped = topNpp.map(item => ({
            name: item.name,
            // Giữ nguyên số gốc từ API (không làm tròn / chia đơn vị)
            actual: item.actual,
            target: item.target,
            pct: item.pct,
          }));
          setTopNppApi(mapped);
        } else {
          setTopNppApi(null);
        }

        // Gọi API cơ cấu ngành hàng (doughnut chart)
        const cate = await getTongQuanNganhHang(null, null, null, dateForApi);
        if (Array.isArray(cate) && cate.length > 0) {
          // Palette màu cho các ngành hàng thêm từ API (khi không có trong categoryData)
          const fallbackColors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'];
          const mappedCategories = cate
            .map((apiItem, idx) => {
              const fromMock = categoryData.find((cat) => cat.name === apiItem.name);
              const color = fromMock?.color ?? fallbackColors[idx % fallbackColors.length];
              return {
                name: apiItem.name,
                percent: apiItem.pct,
                actual: apiItem.actual,
                target: apiItem.target,
                color,
              };
            })
            .sort((a, b) => (Number(b.percent) || 0) - (Number(a.percent) || 0));
          setCategoryApi(mappedCategories);
        } else {
          setCategoryApi(null);
        }

      } catch (error) {
        console.error('Lỗi lấy dữ liệu từ DMS:', error);
        setTargetApiError(error.message || 'Không thể lấy dữ liệu từ DMS');
        setMainTargetApi(null);
      }
    };

    fetchData();
  }, [selectedMonth, selectedYear]); // Gọi lại khi tháng hoặc năm thay đổi (shopid, staffid, role tự đọc từ URL)

  // Tab Quản lý: Hiệu suất Sell out cấp khu vực (ASM) — load ĐỘC LẬP theo tháng đang chọn.
  // Tách khỏi chuỗi await dài ở trên để không bị "đứng hình" khi một API khác lỗi giữa chừng
  // (trước đây getQuanLy là call cuối cùng → lỗi sớm là ASM không cập nhật theo bộ lọc tháng).
  // dateForApi tính trực tiếp từ selectedMonth trong effect để luôn khớp bộ lọc header (không phụ thuộc thứ tự closure helper).
  useEffect(() => {
    if (activeTab !== 'leadership') return undefined; // lazy: chỉ gọi khi mở tab Quản lý (Sell out ASM/GS)
    let cancelled = false;
    const loadAsm = async () => {
      try {
        const [month] = selectedMonth.split('/');
        const monthNoZero = month.replace(/^0+/, '') || month;
        const y = parseInt(selectedMonth.split('/')[1], 10) || new Date().getFullYear();
        const dateForApi = `1/${monthNoZero}/${y}`;
        // Panel GS rỗng cho tới khi click 1 ASM (handleAsmQuanLyClick gọi p5=3 + p6=asm.code).
        const asmResult = await getQuanLy(null, null, null, dateForApi, '2');
        if (cancelled) return;
        setQuanLyAsmList(Array.isArray(asmResult) ? asmResult : []);
        setSelectedQuanLyAsm(null);
        setQuanLyGsList([]);
      } catch (error) {
        console.error('Lỗi lấy Hiệu suất Sell out ASM:', error);
        if (!cancelled) setQuanLyAsmList([]);
      }
    };
    loadAsm();
    return () => {
      cancelled = true;
    };
  }, [selectedMonth, activeTab]);

  // Tab Ngành hàng: cơ cấu ngành hàng gộp theo nhiều tháng đã chọn (productsMonths).
  // Gọi get_tongquan_nganhhang cho từng tháng rồi cộng dồn actual/target theo tên ngành,
  // tính lại tỷ trọng = actual ngành / tổng actual. Độc lập với DatePicker tháng Điều hành.
  useEffect(() => {
    if (activeTab !== 'products') return undefined; // lazy: chỉ gọi khi mở tab Ngành hàng
    let cancelled = false;
    const fallbackColors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'];

    const loadProductsCategory = async () => {
      try {
        const keys = (Array.isArray(productsMonths) ? productsMonths : []).filter(Boolean);
        if (keys.length === 0) {
          if (!cancelled) setCategoryProductsApi(null);
          return;
        }

        const results = await Promise.all(
          keys.map((key) => {
            const [m, y] = key.split('/');
            const monthNoZero = String(parseInt(m, 10));
            const dateForApi = `1/${monthNoZero}/${parseInt(y, 10)}`;
            return getTongQuanNganhHangNpp(null, null, null, dateForApi);
          })
        );
        if (cancelled) return;

        // Danh sách NPP (mã) cho dropdown — gom từ TOÀN BỘ kết quả, KHÔNG phụ thuộc NPP đang chọn
        // (để dropdown ổn định khi đổi lựa chọn).
        const nppSet = new Set();
        results.forEach((arr) => {
          if (Array.isArray(arr)) arr.forEach((it) => { if (it.npp) nppSet.add(it.npp); });
        });
        if (!cancelled) setNppOptions(Array.from(nppSet).sort());

        // Gộp theo tên ngành hàng: cộng actual & target qua các tháng.
        // Lọc theo NPP đang chọn ('all' = tất cả NPP).
        // Lọc: ưu tiên NPP đã chọn ở dropdown; nếu không thì theo node cây (descendantCodes); null = tất cả.
        const shopFilterCodes = selectedNppCode
          ? new Set([selectedNppCode])
          : (selectedShopNode?.descendantCodes || null);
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
            const color = fromMock?.color ?? fallbackColors[idx % fallbackColors.length];
            const percent = totalActual > 0 ? (row.actual / totalActual) * 100 : 0;
            return {
              name: row.name,
              percent: Math.round(percent * 10) / 10,
              actual: row.actual,
              target: row.target,
              color,
            };
          })
          .sort((a, b) => (Number(b.percent) || 0) - (Number(a.percent) || 0));

        if (!cancelled) setCategoryProductsApi(mapped.length > 0 ? mapped : null);
      } catch (error) {
        console.error('Lỗi tải cơ cấu ngành hàng (nhiều tháng):', error);
        if (!cancelled) setCategoryProductsApi(null);
      }
    };

    loadProductsCategory();
    return () => {
      cancelled = true;
    };
  }, [productsMonths, selectedShopNode, selectedNppCode, activeTab]);

  // Xu hướng Sell-in/out: backend get_xuhuong_month trả window theo quý của p4
  // (p4=1/1..1/3 → T01-T03; p4=1/4..1/6 → T04-T06; ...). Gọi 4 lần, mỗi quý 1 lần
  // rồi gộp để có đủ tháng có dữ liệu trong năm. get_xuhuong_year vẫn 1 call.
  useEffect(() => {
    if (activeTab !== 'trend') return undefined; // lazy: chỉ gọi khi mở tab Xu hướng
    let cancelled = false;

    const loadTrends = async () => {
      try {
        const quarterAnchors = [3, 6, 9, 12].map((m) => `1/${m}/${selectedYear}`);
        const [quarterlyTrend, ...monthlyChunks] = await Promise.all([
          getXuhuongYear(null, null, null, `1/1/${selectedYear}`),
          ...quarterAnchors.map((d) => getXuhuongMonth(null, null, null, d)),
        ]);
        if (cancelled) return;

        // Gộp các chunk theo sortKey (số tháng), giữ row đầu nếu trùng
        const merged = new Map();
        for (const chunk of monthlyChunks) {
          for (const row of (chunk || [])) {
            if (row && row.sortKey && !merged.has(row.sortKey)) merged.set(row.sortKey, row);
          }
        }
        const monthlyTrend = Array.from(merged.values()).sort((a, b) => a.sortKey - b.sortKey);

        setTrendQuarterlyApi(Array.isArray(quarterlyTrend) && quarterlyTrend.length > 0 ? quarterlyTrend : null);
        setTrendMonthlyApi(monthlyTrend.length > 0 ? monthlyTrend : null);
      } catch (e) {
        console.error('Lỗi tải xu hướng:', e);
        if (!cancelled) {
          setTrendQuarterlyApi(null);
          setTrendMonthlyApi(null);
        }
      }
    };

    loadTrends();
    return () => { cancelled = true; };
  }, [selectedYear, activeTab]);

  // Chỉ dùng dữ liệu từ API, không dùng dữ liệu mẫu
  // Nếu không có dữ liệu từ API, hiển thị empty state
  const nppListToRender = nppListApi || [];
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

  const [selectedRSM, setSelectedRSM] = useState(null);
  const [selectedASM, setSelectedASM] = useState(null);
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

  const currentASMData = selectedRSM ? selectedRSM.subordinates : [];
  const currentSUPData = selectedASM ? selectedASM.subordinates : [];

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
    if (type === 'RSM') { setSelectedRSM(payload); setSelectedASM(null); }
    else if (type === 'ASM') { setSelectedASM(payload); }
    else if (type === 'SUP' || type === 'NPP') { setModalData(payload); setModalType(type); }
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

  // Format tiền VND: 1 tỉ 684,5 triệu, 500 triệu, ...
  const formatVndShort = (value) => {
    const v = Number(value) || 0;
    if (v >= 1_000_000) {
      const ty = Math.floor(v / 1_000_000_000); // số tỉ
      const remain = v % 1_000_000_000;
      const trieuRaw = remain / 1_000_000;      // số triệu (có thể có .5)

      const parts = [];
      if (ty > 0) {
        parts.push(`${ty} tỉ`);
      }
      if (trieuRaw > 0) {
        const hasDecimal = Math.abs(trieuRaw - Math.round(trieuRaw)) > 1e-6;
        const trieuText = trieuRaw.toLocaleString(CHART_NUMBER_LOCALE, {
          minimumFractionDigits: hasDecimal ? 1 : 0,
          maximumFractionDigits: 1,
        });
        parts.push(`${trieuText} triệu`);
      }

      if (parts.length > 0) return parts.join(' ');
    }

    return v.toLocaleString(CHART_NUMBER_LOCALE);
  };

  // Format giá trị triệu đồng với 1 số thập phân (vd 1,234.5)
  const formatMillion1Decimal = (value) => {
    const v = Number(value) || 0;
    return v.toLocaleString(CHART_NUMBER_LOCALE, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  };

  // Bấm ASM → GS: get_quanly p5=3, p6=asm.code (PKG_TEST filter theo p_staff_code)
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

  const handleAsmQuanLyClick = async (barEvent) => {
    const asm = resolveBarRow(barEvent, quanLyAsmList);
    if (!asm?.code) return;
    const dateForApi = getLeadershipDateForApi();

    setSelectedQuanLyAsm(asm);
    setQuanLyNvPanel(null);
    setQuanLyGsLoading(true);
    setQuanLyGsList([]);
    try {
      const gsFiltered = await getQuanLy(null, null, null, dateForApi, '3', asm.code);
      setQuanLyGsList(filterRealGsRows(gsFiltered));
    } catch (e) {
      console.error('Lỗi lấy danh sách GS theo ASM:', e);
      setQuanLyGsList([]);
    } finally {
      setQuanLyGsLoading(false);
    }
  };

  // Bấm GS → get_quanly_nv: danh sách NVBH
  const handleGsQuanLyClick = async (barEvent) => {
    const ql = resolveBarRow(barEvent, quanLyGsList);
    if (!ql?.code) return;
    const dateForApi = getLeadershipDateForApi();

    setQuanLyNvPanel({ qlName: ql.name, qlCode: ql.code, loading: true, nvList: [] });
    try {
      const nvList = await getQuanLyNv(null, null, null, dateForApi, ql.code);
      setQuanLyNvPanel({
        qlName: ql.name,
        qlCode: ql.code,
        loading: false,
        nvList: Array.isArray(nvList) ? nvList : [],
      });
    } catch (e) {
      console.error('Lỗi lấy danh sách NVBH của quản lý:', e);
      setQuanLyNvPanel({ qlName: ql.name, qlCode: ql.code, loading: false, nvList: [] });
    }
  };

  const handleAlertDetailClick = async (alert) => {
    const status = alert.data?.status;
    const maCode = alert.data?.maCode || '';
    const isNppAlert = status === 1 || status === 3; // NPP Tồn kho cao (1), NPP Doanh số thấp (3)
    const isNvAlert = status === 4 || status === 5;  // NVBH ASO thấp (4), NVBH Doanh số thấp (5)

    const [month] = selectedMonth.split('/');
    const monthNoZero = month.replace(/^0+/, '') || month;
    const dateForApi = `1/${monthNoZero}/${selectedYear}`;

    // Cảnh báo trong chi tiết (get_canhbao_detail_all) – dùng cho cả NPP và NVBH
    let detailAlerts = [];
    try {
      const list = await getCanhBaoDetailAll(null, null, null, dateForApi, status, maCode);
      detailAlerts = Array.isArray(list) ? list : [];
    } catch (_) { }

    if (isNppAlert && maCode) {
      try {
        const detail = await getCanhBaoDetailNpp(null, null, null, dateForApi, status, maCode);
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
        const detail = await getCanhBaoDetailNv(null, null, null, dateForApi, status, maCode);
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

  // Gom toàn bộ state/handler chia sẻ cho các tab con qua Context
  const __dashCtx = {
    monthlyTargetApi, monthlyActualApi, gapApi, percentageApi, pendingApprovalApi,
    hotspotLeftHeight, isLgUp, remainingDaysApi, targetPerDayApi, shopCountApi, staffCountApi,
    nppListApi, staffListApi, staffDetailApi, staffSummaryApi, targetApiError, mainTargetApi,
    productTrendApi, canhBaoListApi, topNppApi, categoryApi, trendQuarterlyApi, trendMonthlyApi,
    quanLyAsmList, quanLyGsList, selectedQuanLyAsm, quanLyGsLoading, quanLyNvPanel,
    selectedMonth, sellInOutMonths, productsMonths, categoryProductsApi, selectedNpp, nppOptions,
    selectedShopNode, shopNodes, selectedNppCode, activeTab, selectedRSM, selectedASM,
    modalData, modalType, trendView, isSidebarOpen, isSidebarCollapsed, expandedPanel,
    setMonthlyTargetApi, setMonthlyActualApi, setGapApi, setPercentageApi, setPendingApprovalApi,
    setHotspotLeftHeight, setIsLgUp, setRemainingDaysApi, setTargetPerDayApi, setShopCountApi, setStaffCountApi,
    setNppListApi, setStaffListApi, setStaffDetailApi, setStaffSummaryApi, setTargetApiError, setMainTargetApi,
    setProductTrendApi, setCanhBaoListApi, setTopNppApi, setCategoryApi, setTrendQuarterlyApi, setTrendMonthlyApi,
    setQuanLyAsmList, setQuanLyGsList, setSelectedQuanLyAsm, setQuanLyGsLoading, setQuanLyNvPanel,
    setSelectedMonth, setSellInOutMonths, setProductsMonths, setCategoryProductsApi, setSelectedNpp, setNppOptions,
    setSelectedShopNode, setShopNodes, setSelectedNppCode, setActiveTab, setSelectedRSM, setSelectedASM,
    setModalData, setModalType, setTrendView, setIsSidebarOpen, setIsSidebarCollapsed, setExpandedPanel,
    alertsForCards, canhBaoListVisible, closeMobileSidebar, closePanelFocus, currentASMData, currentSUPData,
    filterRealGsRows, formatMillion1Decimal, formatVndShort, getLeadershipDateForApi,
    handleAlertDetailClick, handleAsmQuanLyClick, handleBarClick, handleGsQuanLyClick,
    hotspotLeftObsRef, hotspotLeftRef, isHiddenAsoThapZero, navBtnClass, navLabelClass,
    nppGroups, nppListToRender, nppOptionsFromTree, nvbhPerformanceSummary, openPanelFocus,
    resolveBarRow, selectedYear, staffDetailListToRender, staffListToRender, staffScatterData, trendMonthlyPadded,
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
          {/* Nút ba chấm cũ: giữ lại để tương thích thao tác trước đây */}
          {/* <button
            type="button"
            className="hidden lg:inline-flex p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            onClick={() => setIsSidebarCollapsed((prev) => !prev)}
            title={isSidebarCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
          >
            <MoreHorizontal className="w-4 h-4" />
          </button> */}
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

        </div>
      </main>

      <DrillDownModal isOpen={!!modalData} onClose={() => setModalData(null)} title={modalType} data={modalData} type={modalType} />
    </div>
    </DashboardContext.Provider>
  );
}

