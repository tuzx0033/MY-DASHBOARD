/**
 * TAB ĐỘI NGŨ NVBH — ma trận hiệu suất + scatter tiến độ/viếng thăm.
 * API DMS sử dụng:
 *   • get_nvbh_detail   (PKG_DASHBOARD) → chi tiết từng NVBH (scatter + bảng)
 *   • get_nvbh_tonghop  (PKG_TEST)      → tổng hợp NV (TONG_NV, TOP/WARN/CRIT)
 *   (computeNvbhPerformanceSummary: tính tóm tắt từ get_nvbh_detail, không gọi API)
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

export default function StaffMatrixTab() {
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
            <div className="space-y-6">
              {/* flex cũ: "flex gap-6" */}
              <div className="flex flex-col lg:flex-row gap-6">
                <div className={`flex-1 bg-white p-6 rounded-xl border border-slate-200 shadow-sm ${expandedPanel === 'staff_scatter' ? 'fixed inset-4 z-50 h-[calc(100vh-2rem)]' : (expandedPanel ? 'hidden' : '')}`}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2"><LayoutGrid className="w-5 h-5 text-indigo-600" /> Ma trận Năng lực NVBH (Scatter)</h3>
                    <button
                      type="button"
                      onClick={() => expandedPanel === 'staff_scatter' ? closePanelFocus() : openPanelFocus('staff_scatter')}
                      className="p-2 rounded-lg border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50 transition-colors"
                      title={expandedPanel === 'staff_scatter' ? 'Đóng xem riêng' : 'Mở rộng xem riêng'}
                    >
                      {expandedPanel === 'staff_scatter' ? <X className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-sm text-slate-500 mb-6">
                    Trục X: % đạt chỉ tiêu (0–100%, chuẩn hoá) | Trục Y: Doanh số thực đạt (Tr). Ngưỡng: 50% (cam), 90% (xanh).
                  </p>
                  <div className={expandedPanel === 'staff_scatter' ? 'h-[calc(100%-5rem)]' : 'h-64 sm:h-80'}>
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }} data={staffScatterData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" dataKey="progressPct" name="% Đạt" unit="%" domain={[0, 120]} tick={{ fontSize: 11 }} />
                        <YAxis type="number" dataKey="salesNum" name="Doanh số" unit=" Tr" tick={{ fontSize: 11 }} />
                        <Tooltip
                          cursor={{ strokeDasharray: '3 3' }}
                          formatter={(value, name) => {
                            if (name === '% Đạt' || name === 'progressPct') return [`${Number(value).toFixed(1)}%`, '% Đạt chỉ tiêu'];
                            if (name === 'Doanh số' || name === 'salesNum') return [`${Number(value).toFixed(1)} Tr`, 'Doanh số thực đạt'];
                            return [value, name];
                          }}
                        />
                        {/* Cũ: chỉ đường 80% xanh — đồng bộ thẻ performance: 50% (cam) / 90% (xanh). */}
                        <ReferenceLine
                          x={50}
                          stroke="#f97316"
                          strokeDasharray="4 4"
                          strokeWidth={2}
                          label={{ position: 'top', value: '50% (Warning / Critical)', fill: '#c2410c', fontSize: 10 }}
                        />
                        <ReferenceLine
                          x={90}
                          stroke="#10b981"
                          strokeDasharray="4 4"
                          strokeWidth={2}
                          label={{ position: 'top', value: 'KPI đạt (90%)', fill: '#047857', fontSize: 10 }}
                        />
                        {/* Cũ: ReferenceLine y=100 "Avg Sales" — giữ tham chiếu TB (tùy chỉnh sau theo API). */}
                        <ReferenceLine y={100} stroke="#3b82f6" strokeDasharray="3 3" label={{ position: 'right', value: 'Avg Sales', fill: '#3b82f6', fontSize: 10 }} />
                        <Scatter name="Staff" fill="#8884d8">
                          {staffScatterData.map((entry, index) => {
                            const np = entry.progressPct;
                            return (
                              <Cell
                                key={`cell-${index}`}
                                fill={np >= 90 ? '#10b981' : np >= 50 ? '#f59e0b' : '#ef4444'}
                              />
                            );
                          })}
                        </Scatter>
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* width cũ: "w-72" */}
                <div className="w-full lg:w-72 space-y-4">
                  <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                    <h4 className="font-bold text-emerald-800 text-sm mb-1">Excellent (Top Performance)</h4>
                    <div className="text-2xl font-black text-emerald-600 leading-tight">
                      <span>{nvbhPerformanceSummary.countTop}</span>
                      <span className="text-lg text-emerald-700 font-bold">
                        {' '}
                        / {nvbhPerformanceSummary.totalWithTarget}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-emerald-800 mt-0.5">{nvbhPerformanceSummary.pctTop.toFixed(1)}%</p>
                    <p className="text-xs text-emerald-600 mt-1">Đạt ≥ 90% chỉ tiêu (NV có chỉ tiêu sell &gt; 0).</p>
                  </div>
                  <div className="bg-orange-50 p-4 rounded-xl border border-orange-100">
                    <h4 className="font-bold text-orange-800 text-sm mb-1">Cần cải thiện (Warning)</h4>
                    <div className="text-2xl font-black text-orange-600 leading-tight">
                      <span>{nvbhPerformanceSummary.countWarn}</span>
                      <span className="text-lg text-orange-700 font-bold">
                        {' '}
                        / {nvbhPerformanceSummary.totalWithTarget}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-orange-800 mt-0.5">{nvbhPerformanceSummary.pctWarn.toFixed(1)}%</p>
                    <p className="text-xs text-orange-600 mt-1">Đạt từ 50% đến dưới 90% chỉ tiêu.</p>
                  </div>
                  <div className="bg-rose-50 p-4 rounded-xl border border-rose-100">
                    <h4 className="font-bold text-rose-800 text-sm mb-1">Yếu kém (Critical)</h4>
                    <div className="text-2xl font-black text-rose-600 leading-tight">
                      <span>{nvbhPerformanceSummary.countCrit}</span>
                      <span className="text-lg text-rose-700 font-bold">
                        {' '}
                        / {nvbhPerformanceSummary.totalWithTarget}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-rose-800 mt-0.5">{nvbhPerformanceSummary.pctCrit.toFixed(1)}%</p>
                    <p className="text-xs text-rose-600 mt-1">Đạt dưới 50% chỉ tiêu.</p>
                  </div>
                  <p className="text-[11px] text-slate-600 bg-slate-50 rounded-lg border border-slate-100 px-3 py-2">
                    Tổng NVBH (chỉ tiêu &gt; 0): <b>{nvbhPerformanceSummary.totalWithTarget}</b>
                    {' · '}
                    Đạt ≥90%: <b>{nvbhPerformanceSummary.ge90Count}</b>/{nvbhPerformanceSummary.totalWithTarget}
                    {nvbhPerformanceSummary.source === 'detail' ? (
                      <span className="block mt-1 text-amber-700">
                        Đang tính từ chi tiết NVBH — kiểm tra API get_nvbh_tonghop trả đủ 4 cột (Top, Warning, Critical, Tổng).
                      </span>
                    ) : null}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                  <h3 className="font-bold text-slate-800">Chi tiết Hồ sơ NVBH</h3>
                  <div className="flex gap-2">
                    <button className="p-2 bg-white border border-slate-200 rounded hover:bg-slate-50"><Filter className="w-4 h-4 text-slate-500" /></button>
                  </div>
                </div>
                {/* Mobile (<md): card view — mỗi NVBH = 1 card stacked vertical, dễ đọc không cần scroll ngang */}
                <div className="md:hidden divide-y divide-slate-100 max-h-[70vh] overflow-y-auto">
                  {staffDetailListToRender.map((staff, idx) => {
                    const statusColor = staff.status === 'Excellent' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                      staff.status === 'Good' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                      staff.status === 'Warning' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                      'bg-rose-100 text-rose-700 border-rose-200';
                    const progressColor = staff.progress >= 90 ? 'bg-emerald-500' :
                      staff.progress >= 50 ? 'bg-orange-500' : 'bg-rose-500';
                    return (
                      <div key={idx} className="p-3 hover:bg-slate-50 transition-colors">
                        {/* Hàng 1: tên + status badge */}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <CallButton phone={staff.phone} label="" className="p-1.5 border-blue-100 text-blue-600 bg-blue-50 shrink-0" />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-700 truncate">{staff.name}</div>
                              <div className="text-[11px] text-slate-400 truncate">{staff.phone}</div>
                            </div>
                          </div>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${statusColor}`}>{staff.status}</span>
                        </div>
                        {/* Hàng 2: SUP / ASM */}
                        <div className="text-xs text-slate-600 mb-2">
                          <span className="text-slate-400">SUP:</span> <span className="font-medium">{staff.supName}</span>
                          {staff.asmName && <span className="text-[10px] text-slate-400"> · {staff.asmName}</span>}
                        </div>
                        {/* Hàng 3: chỉ tiêu / thực đạt */}
                        <div className="flex justify-between text-xs mb-2">
                          <span className="text-slate-500">Chỉ tiêu: <b className="text-slate-700">{staff.target}</b> tr</span>
                          <span className="text-slate-500">Thực đạt: <b className="text-slate-800">{staff.sales}</b> tr</span>
                        </div>
                        {/* Hàng 4: progress bar */}
                        <div className="flex items-center gap-2 mb-2">
                          <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div className={`h-full rounded-full ${progressColor}`} style={{ width: `${Math.min(staff.progress, 100)}%` }}></div>
                          </div>
                          <span className="text-xs font-bold w-10 text-right">{staff.progress}%</span>
                        </div>
                        {/* Hàng 5: V / A */}
                        <div className="flex gap-2 text-[10px] text-slate-500">
                          <div className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">Viếng thăm: <b>{staff.visits}</b></div>
                          <div className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">ASO: <b>{staff.aso}%</b></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {/* Tablet/Desktop (≥md): bảng đầy đủ 7 cột */}
                <div className="hidden md:block staff-table-scroll scroll-hint-x overflow-x-auto overflow-y-auto max-h-[70vh] md:max-h-none md:overflow-y-visible">
                  <table className="w-full text-sm text-left min-w-[640px]">
                    <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[11px] tracking-wider">
                      <tr>
                        <th className="px-6 py-3">Nhân viên</th>
                        <th className="px-6 py-3">Quản lý trực tiếp (SUP)</th>
                        <th className="px-6 py-3 text-center">Trạng thái</th>
                        <th className="px-6 py-3 text-right">Chỉ tiêu (Tr)</th>
                        <th className="px-6 py-3 text-right">Thực đạt (Tr)</th>
                        <th className="px-6 py-3 text-center">% Hoàn thành</th>
                        <th className="px-6 py-3 text-center">Hoạt động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {staffDetailListToRender.map((staff, idx) => (
                        <tr key={idx} className="hover:bg-slate-50 transition-colors group">
                          <td className="px-6 py-3">
                            <div className="flex items-center gap-2">
                              <CallButton phone={staff.phone} label="" className="p-1.5 border-blue-100 text-blue-600 bg-blue-50" />
                              <div>
                                <div className="font-bold text-slate-700">{staff.name}</div>
                                <div className="text-xs text-slate-400">{staff.phone}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-3 text-slate-600">
                            <div className="font-medium">{staff.supName}</div>
                            <div className="text-[10px] text-slate-400">{staff.asmName}</div>
                          </td>
                          <td className="px-6 py-3 text-center">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${staff.status === 'Excellent' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                              staff.status === 'Good' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                                staff.status === 'Warning' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                                  'bg-rose-100 text-rose-700 border-rose-200'
                              }`}>
                              {staff.status}
                            </span>
                          </td>
                          <td className="px-6 py-3 text-right font-medium text-slate-600">{staff.target}</td>
                          <td className="px-6 py-3 text-right font-bold text-slate-800">{staff.sales}</td>
                          <td className="px-6 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                <div className={`h-full rounded-full ${staff.progress >= 90 ? 'bg-emerald-500' :
                                  staff.progress >= 50 ? 'bg-orange-500' : 'bg-rose-500'
                                  }`} style={{ width: `${Math.min(staff.progress, 100)}%` }}></div>
                              </div>
                              <span className="text-xs font-bold w-8 text-right">{staff.progress}%</span>
                            </div>
                          </td>
                          <td className="px-6 py-3 text-center">
                            <div className="flex justify-center gap-2 text-[10px] text-slate-500">
                              <div className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200" title="Viếng thăm">V: <b>{staff.visits}</b></div>
                              <div className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200" title="ASO">A: <b>{staff.aso}%</b></div>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
  );
}
