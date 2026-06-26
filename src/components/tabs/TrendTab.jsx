/**
 * TAB XU HƯỚNG — biểu đồ xu hướng doanh số theo quý/tháng.
 * API DMS sử dụng:
 *   • get_xuhuong_year   (PKG_DASHBOARD) → xu hướng theo quý (trendQuarterlyApi)
 *   • get_xuhuong_month  (PKG_DASHBOARD) → xu hướng theo tháng (trendMonthlyApi)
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

export default function TrendTab() {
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
            <div className="bg-white p-4 sm:p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4 sm:mb-6">
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-bold text-slate-800">
                    <span className="truncate">Xu hướng doanh số (Sell-In và Sell-Out)</span>
                  </h3>
                  {/* Cũ: tiêu đề «Phân tích Tăng trưởng…» + đoạn dài về năm / bộ lọc tháng — user bỏ đoạn sau em dash, đổi title. */}
                  <p className="text-xs sm:text-sm text-slate-500">So sánh hiệu suất qua các thời kỳ.</p>
                </div>
                <div className="flex bg-slate-100 p-1 rounded-lg shrink-0">
                  <button onClick={() => setTrendView('Quarter')} className={`px-4 py-2 text-sm font-bold rounded-md transition-all min-h-10 ${trendView === 'Quarter' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 active:bg-slate-200'}`}>Theo Quý</button>
                  <button onClick={() => setTrendView('Month')} className={`px-4 py-2 text-sm font-bold rounded-md transition-all min-h-10 ${trendView === 'Month' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 active:bg-slate-200'}`}>Theo Tháng</button>
                </div>
              </div>
              <div className="h-72 sm:h-96">
                {(() => {
                  const trendChartData = (trendView === 'Quarter' ? trendQuarterlyApi : trendMonthlyPadded) || [];
                  const trendMax = trendChartData.reduce((m, d) => Math.max(m, d.sellIn || 0, d.sellOut || 0), 0);
                  const trendAxis = computeNiceAxisDomain(trendMax);
                  return trendChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={trendChartData}
                      margin={{ top: 28, right: 16, bottom: 8, left: 0 }}
                      barCategoryGap={trendView === 'Quarter' ? '25%' : '10%'}
                      barGap={2}
                    >
                      {/* Cũ: <CartesianGrid strokeDasharray="3 3" vertical={false} /> — user xoá đường kẻ ngang nét đứt */}
                      {/* interval={0} ép hiện đủ tick (Tháng 01..Tháng 12); monthly xoay -35° để 12 label "Tháng XX" không đè nhau trên mobile */}
                      <XAxis
                        dataKey="name"
                        interval={0}
                        tick={{ fontSize: 11 }}
                        angle={trendView === 'Month' ? -35 : 0}
                        textAnchor={trendView === 'Month' ? 'end' : 'middle'}
                        height={trendView === 'Month' ? 60 : 30}
                      />
                      <YAxis yAxisId="left" tickFormatter={formatCurrencyAxis} width={60} domain={trendAxis.domain} ticks={trendAxis.ticks} />
                      <Tooltip formatter={(val) => [`${(val / 1000000000).toFixed(2)} Tỷ`]} />
                      <Legend />
                      {/* barSize tăng 20→32→64 (Theo Tháng) cho cột dày gấp 2; Quarter giữ 40.
                          barCategoryGap 10% để thu hẹp khoảng trắng giữa các tháng.
                          Cũ: có <Line> "% Tăng trưởng" vàng #f59e0b + YAxis right — user bỏ đi cho chart gọn. */}
                      <Bar yAxisId="left" dataKey="sellIn" name="Sell-In" fill="#3b82f6" barSize={trendView === 'Quarter' ? 40 : 64} radius={[4, 4, 0, 0]}>
                        <LabelList
                          dataKey="sellIn"
                          position="top"
                          formatter={(v) => `${(Number(v) / 1_000_000_000).toFixed(1)} Tỷ`}
                          style={{ fontSize: 10, fontWeight: 700, fill: '#1e40af' }}
                        />
                      </Bar>
                      <Bar yAxisId="left" dataKey="sellOut" name="Sell-Out" fill="#10b981" barSize={trendView === 'Quarter' ? 40 : 64} radius={[4, 4, 0, 0]}>
                        <LabelList
                          dataKey="sellOut"
                          position="top"
                          formatter={(v) => `${(Number(v) / 1_000_000_000).toFixed(1)} Tỷ`}
                          style={{ fontSize: 10, fontWeight: 700, fill: '#065f46' }}
                        />
                      </Bar>
                    </ComposedChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">{NO_DATA_LABEL}</div>
                );
                })()}
              </div>
            </div>
  );
}
