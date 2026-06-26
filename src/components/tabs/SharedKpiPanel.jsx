/**
 * PANEL 5 KPI DÙNG CHUNG — hiển thị ở mọi tab TRỪ Điều hành / Báo cáo lũy tiến / Ngành hàng.
 * API DMS sử dụng:
 *   • get_targer_main  (PKG_DASHBOARD) → 5 KPI: Sell-in, Sell-out, NPP active, ASO, Nhân sự (mainTargetApi)
 * (Data fetch ở Dashboard.jsx → vào panel qua DashboardContext.)
 */
import { createPortal } from 'react-dom';
import DatePicker from 'react-datepicker';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  Cell, Scatter, ScatterChart, ReferenceLine, ComposedChart, Line, LabelList, AreaChart, Area, Treemap
} from 'recharts';
import {
  AlertTriangle, Users, Package, MapPin, ShoppingCart, UserCheck,
  Activity, DollarSign, Layers, Briefcase, Crown, Medal,
  ChevronRight, TrendingUp, AlertOctagon, Filter, LayoutGrid, Zap, Target,
  Calendar, Flame, CheckCircle2, Inbox, Database, Lock, Maximize2, Table2, Menu, X, MoreHorizontal,
} from 'lucide-react';
import {
  trendDataQuarterly, trendDataMonthly, categoryData, distributorData,
  managementHierarchy, kpiData, productDailyTrend,
  CURRENT_DATE, REMAINING_DAYS, MONTHLY_TARGET, GAP, REQUIRED_DAILY, CURRENT_AVG_DAILY,
} from '../../data/constants.js';
import {
  getAllStaff, getExecutiveState, formatCurrencyAxis, computeNiceAxisDomain,
  normalizeAchievementPercent, normalizePhoneForTel, resolveExecutiveRemainingDays,
} from '../../utils/helpers.js';
import {
  getTargetMonth, getTargetDays, getTargetNpp, getTargetNv, getTargetMain,
  getNvbhDetail, getNvbhTongHop, computeNvbhPerformanceSummary, getSpTrongTam,
  getTongQuanTopNpp, getTongQuanNganhHang, getTongQuanNganhHangNpp,
  getCanhBao, getCanhBaoDetailNpp, getCanhBaoDetailNv, getCanhBaoDetailAll,
  getXuhuongYear, getXuhuongMonth, getQuanLy, getQuanLyNv,
} from '../../services/api.js';
import { AlertBadge } from '../AlertBadge.jsx';
import { CallButton } from '../CallButton.jsx';
import { KPICard } from '../KPICard.jsx';
import { DrillDownModal } from '../DrillDownModal.jsx';
import SellOutReportsTab from '../SellOutReportsTab.jsx';
import SellInOutKpiPanel from '../SellInOutKpiPanel.jsx';
import ShopTreeSelect from '../ShopTreeSelect.jsx';
import CoverageReportTab from '../CoverageReportTab.jsx';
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
} from '../dashboard/chartHelpers.jsx';
import { useDashboard } from '../dashboard/DashboardContext.js';

export default function SharedKpiPanel() {
  const {
    monthlyTargetApi, monthlyActualApi, gapApi, percentageApi, pendingApprovalApi,
    hotspotLeftHeight, isLgUp, remainingDaysApi, targetPerDayApi, shopCountApi, staffCountApi,
    nppListApi, staffListApi, staffDetailApi, staffSummaryApi, targetApiError, mainTargetApi,
    productTrendApi, canhBaoListApi, topNppApi, categoryApi, trendQuarterlyApi, trendMonthlyApi,
    quanLyAsmList, quanLyGsList, selectedQuanLyAsm, quanLyGsLoading, quanLyNvPanel,
    selectedMonth, sellInOutMonths, productsMonths, categoryProductsApi, selectedNpp, nppOptions,
    selectedShopNode, shopNodes, selectedNppCode, activeTab, selectedRSM, selectedASM,
    modalData, modalType, trendView, isSidebarOpen, isSidebarCollapsed, expandedPanel, categoryLegendExpanded,
    setMonthlyTargetApi, setMonthlyActualApi, setGapApi, setPercentageApi, setPendingApprovalApi,
    setHotspotLeftHeight, setIsLgUp, setRemainingDaysApi, setTargetPerDayApi, setShopCountApi, setStaffCountApi,
    setNppListApi, setStaffListApi, setStaffDetailApi, setStaffSummaryApi, setTargetApiError, setMainTargetApi,
    setProductTrendApi, setCanhBaoListApi, setTopNppApi, setCategoryApi, setTrendQuarterlyApi, setTrendMonthlyApi,
    setQuanLyAsmList, setQuanLyGsList, setSelectedQuanLyAsm, setQuanLyGsLoading, setQuanLyNvPanel,
    setSelectedMonth, setSellInOutMonths, setProductsMonths, setCategoryProductsApi, setSelectedNpp, setNppOptions,
    setSelectedShopNode, setShopNodes, setSelectedNppCode, setActiveTab, setSelectedRSM, setSelectedASM,
    setModalData, setModalType, setTrendView, setIsSidebarOpen, setIsSidebarCollapsed, setExpandedPanel, setCategoryLegendExpanded,
    alertsForCards, canhBaoListVisible, closeMobileSidebar, closePanelFocus, currentASMData, currentSUPData,
    filterRealGsRows, formatMillion1Decimal, formatVndShort, getLeadershipDateForApi,
    handleAlertDetailClick, handleAsmQuanLyClick, handleBarClick, handleGsQuanLyClick,
    hotspotLeftObsRef, hotspotLeftRef, isHiddenAsoThapZero, navBtnClass, navLabelClass,
    nppGroups, nppListToRender, nppOptionsFromTree, nvbhPerformanceSummary, openPanelFocus,
    resolveBarRow, selectedYear, staffDetailListToRender, staffListToRender, staffScatterData, trendMonthlyPadded,
  } = useDashboard();

  return (
            <>
              {/* Sell-in/out chọn nhiều tháng trong tab Báo cáo lũy tiến + tab Ngành hàng (SellInOutKpiPanel). Các tab khác: 5 KPI theo tháng Điều hành — get_targer_main. */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
              <KPICard
                data={{
                  label: 'SELL-IN',
                  value: mainTargetApi?.sellIn
                    ? String(mainTargetApi.sellIn.value ?? '').trim()
                    : kpiData.sellIn.value,
                  sub: mainTargetApi?.sellIn
                    ? `${String(mainTargetApi.sellIn.pct ?? '').trim()} Target`
                    : kpiData.sellIn.sub,
                  trend: mainTargetApi?.sellIn
                    ? String(mainTargetApi.sellIn.growth ?? '').trim()
                    : kpiData.sellIn.trend,
                  pos: mainTargetApi?.sellIn
                    ? !String(mainTargetApi.sellIn.growth ?? '').includes('-')
                    : kpiData.sellIn.pos,
                  pct: mainTargetApi?.sellIn
                    ? parseFloat(String(mainTargetApi.sellIn.pct ?? '').replace('%', '').replace(',', '.')) || 0
                    : kpiData.sellIn.pct,
                }}
                icon={DollarSign}
                color={{ bg: 'bg-blue-100', text: 'text-blue-600', bar: 'bg-blue-500' }}
              />
                        <KPICard
                data={{
                  label: 'SELL-OUT',
                  value: mainTargetApi?.sellOut
                    ? String(mainTargetApi.sellOut.value ?? '').trim()
                    : kpiData.sellOut.value,
                  sub: mainTargetApi?.sellOut
                    ? `${String(mainTargetApi.sellOut.pct ?? '').trim()} Target`
                    : kpiData.sellOut.sub,
                  trend: mainTargetApi?.sellOut
                    ? String(mainTargetApi.sellOut.growth ?? '').trim()
                    : kpiData.sellOut.trend,
                  pos: mainTargetApi?.sellOut
                    ? !String(mainTargetApi.sellOut.growth ?? '').includes('-')
                    : kpiData.sellOut.pos,
                  pct: mainTargetApi?.sellOut
                    ? parseFloat(String(mainTargetApi.sellOut.pct ?? '').replace('%', '').replace(',', '.')) || 0
                    : kpiData.sellOut.pct,
                }}
                icon={Package}
                color={{ bg: 'bg-indigo-100', text: 'text-indigo-600', bar: 'bg-indigo-500' }}
              />
              <KPICard
                data={{
                  label: 'NPP ACTIVE',
                  value: mainTargetApi?.npp
                    ? String(mainTargetApi.npp.active ?? '').trim()
                    : kpiData.activeNPP.value,
                  sub: mainTargetApi?.npp
                    ? `${String(mainTargetApi.npp.pct ?? '').trim()} Target`
                    : kpiData.activeNPP.sub,
                  trend: mainTargetApi?.npp
                    ? String(mainTargetApi.npp.pct ?? '').trim()
                    : kpiData.activeNPP.trend,
                  pos: mainTargetApi?.npp
                    ? (parseFloat(String(mainTargetApi.npp.pct ?? '').replace('%', '').replace(',', '.')) || 0) >= 80
                    : kpiData.activeNPP.pos,
                  pct: mainTargetApi?.npp
                    ? parseFloat(String(mainTargetApi.npp.pct ?? '').replace('%', '').replace(',', '.')) || 0
                    : kpiData.activeNPP.pct,
                }}
                icon={MapPin}
                color={{ bg: 'bg-amber-100', text: 'text-amber-600', bar: 'bg-amber-500' }}
              />
              <KPICard
                data={{
                  label: 'ASO RATE',
                  value: mainTargetApi?.aso
                    ? String(mainTargetApi.aso.target ?? '').trim()
                    : kpiData.aso.value,
                  sub: mainTargetApi?.aso ? 'Target hệ thống' : kpiData.aso.sub,
                  trend: mainTargetApi?.aso
                    ? String(mainTargetApi.aso.target ?? '').trim()
                    : kpiData.aso.trend,
                  pos: mainTargetApi?.aso
                    ? (parseFloat(String(mainTargetApi.aso.target ?? '').replace('%', '').replace(',', '.')) || 0) >= 70
                    : kpiData.aso.pos,
                  pct: mainTargetApi?.aso
                    ? parseFloat(String(mainTargetApi.aso.target ?? '').replace('%', '').replace(',', '.')) || 0
                    : kpiData.aso.pct,
                }}
                icon={ShoppingCart}
                color={{ bg: 'bg-emerald-100', text: 'text-emerald-600', bar: 'bg-emerald-500' }}
              />
              <KPICard
                data={{
                  label: 'NHÂN SỰ',
                  value: mainTargetApi?.staff
                    ? String(mainTargetApi.staff.active ?? '').trim()
                    : kpiData.activeNV.value,
                  sub: mainTargetApi?.staff
                    ? `${String(mainTargetApi.staff.pct ?? '').trim()} Target`
                    : kpiData.activeNV.sub,
                  trend: mainTargetApi?.staff
                    ? String(mainTargetApi.staff.pct ?? '').trim()
                    : kpiData.activeNV.trend,
                  pos: mainTargetApi?.staff
                    ? (parseFloat(String(mainTargetApi.staff.pct ?? '').replace('%', '').replace(',', '.')) || 0) >= 80
                    : kpiData.activeNV.pos,
                  pct: mainTargetApi?.staff
                    ? parseFloat(String(mainTargetApi.staff.pct ?? '').replace('%', '').replace(',', '.')) || 0
                    : kpiData.activeNV.pct,
                }}
                icon={UserCheck}
                color={{ bg: 'bg-violet-100', text: 'text-violet-600', bar: 'bg-violet-500' }}
              />
         
    
            </div>
            </>
  );
}
