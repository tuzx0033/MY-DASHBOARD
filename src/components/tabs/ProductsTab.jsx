/**
 * TAB NGÀNH HÀNG — KPI Sell-in/out chọn nhiều tháng + cơ cấu ngành hàng gộp.
 * API DMS sử dụng:
 *   • get_tongquan_nganhhang  (PKG_TEST) → cơ cấu ngành hàng chi tiết theo NPP/tháng (categoryProductsApi)
 *   (KPI Sell-in/out nhiều tháng: SellInOutKpiPanel — có bộ chọn tháng riêng)
 * (Data fetch ở Dashboard.jsx → vào tab qua DashboardContext.)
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

export default function ProductsTab() {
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
            <div className="space-y-4">
              {/* Bộ chọn nhiều tháng + bộ lọc ĐƠN VỊ (chung hàng, bên phải) + 2 thẻ SELL-IN/SELL-OUT */}
              <SellInOutKpiPanel
                months={productsMonths}
                onMonthsChange={setProductsMonths}
                shopCode={selectedShopNode?.shopCode || ''}
                filterSlot={
                  <ShopTreeSelect
                    value={selectedShopNode}
                    onChange={setSelectedShopNode}
                    onNodesLoaded={setShopNodes}
                  />
                }
              />

              {/* Fallback khi chưa có dữ liệu API */}
              {(!categoryProductsApi || categoryProductsApi.length === 0) ? (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col items-center justify-center p-12 text-center min-h-[320px]">
                  <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mb-4">
                    <Lock className="w-8 h-8 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-700 mb-2">Không có dữ liệu</h3>
                  <p className="text-sm text-slate-500">{NO_DATA_LABEL}</p>
                </div>
              ) : (
                <CategoryHorizontalBarChart data={categoryProductsApi} />
              )}
            </div>
  );
}
