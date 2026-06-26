/**
 * TAB ĐIỀU HÀNH (3 phút) — "kết luận ngay" + điểm nóng cần xử lý.
 * API DMS sử dụng:
 *   • get_targer_month  (PKG_TEST)      → chỉ tiêu / thực đạt / gap / % / chưa duyệt
 *   • get_targer_days   (PKG_DASHBOARD) → số ngày còn lại, target/ngày
 *   • get_targer_npp    (PKG_DASHBOARD) → NPP nguy cơ (các nhóm điểm nóng)
 *   • get_targer_nv     (PKG_DASHBOARD) → danh sách nhân sự yếu kém
 *   • get_sp_trongtam   (PKG_DASHBOARD) → diễn biến sản phẩm trọng tâm
 * (Data fetch ở Dashboard.jsx → đẩy vào tab qua DashboardContext.)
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

export default function ExecutiveTab() {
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
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">

              {/* 1. CHỐT KẾT LUẬN NGAY (THE VERDICT) */}
              <div className={`rounded-2xl p-4 sm:p-6 text-white shadow-xl relative overflow-hidden ${executiveState.color}`}>
                <div className="absolute top-0 right-0 p-4 sm:p-8 opacity-10"><AlertTriangle className="w-32 h-32 sm:w-64 sm:h-64" /></div>
                {/* grid cũ: "relative z-10 grid grid-cols-3 gap-8" */}
                <div className="relative z-10 grid gap-5 sm:gap-8 grid-cols-1 lg:grid-cols-3">
                  {/* Cột 1: Kết luận chung */}
                  <div className="col-span-1 lg:border-r lg:border-white/20 lg:pr-6 pb-6 lg:pb-0">
                    {/* Code cũ — DatePicker tháng trong hero Điều hành (đã chuyển lên header)
                    <div className="flex items-center gap-2 mb-4">
                      <div className="flex items-center gap-2">
                        <DatePicker
                          selected={(() => {
                            const [month, year] = selectedMonth.split('/');
                            return new Date(parseInt(year), parseInt(month) - 1, 1);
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
                          popperPlacement="bottom-start"
                          className="px-2 py-1 text-xs bg-white/20 border border-white/30 rounded backdrop-blur-sm text-white placeholder-white/70 focus:ring-2 focus:ring-white/50 focus:border-white/50"
                          wrapperClassName="date-picker-wrapper"
                          calendarClassName="date-picker-calendar"
                        />
                      </div>
                      <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold uppercase backdrop-blur-sm">Tháng {selectedMonth}</span>
                    </div>
                    */}
                    <h1 className="text-4xl sm:text-5xl font-black mb-1 leading-none">
                      {/* Code cũ — PTMUCTIEU dạng 0–1 hiển thị sai nếu không nhân 100: `${percentageApi.toFixed(1)}%` */}
                      {percentageApi !== null && percentageApi !== undefined
                        ? `${Number(percentageApi).toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}%`
                        : `${executiveState.score}%`
                      }
                    </h1>
                    {/* UI cũ - giữ lại để tham chiếu */}
                    {/* Mục tiêu tháng (dữ liệu tĩnh ban đầu) */}
                    {/* <div className="text-lg opacity-90 font-medium mb-4">Mục tiêu tháng: {MONTHLY_TARGET.toLocaleString()} Tr</div> */}
                    {/* <div className="text-lg opacity-90 font-medium mb-1">
                      Mục tiêu tháng:{' '}
                      {monthlyTargetApi !== null && monthlyTargetApi !== undefined
                        ? `${Math.round(monthlyTargetApi / 1_000_000).toLocaleString('vi-VN')} Tr`
                        : `${MONTHLY_TARGET.toLocaleString()} Tr`
                      }
                    </div> */}
                    {/* {monthlyTargetApi !== null && (
                      <div className="text-xs opacity-60 text-white/70">
                        (API: {monthlyTargetApi.toLocaleString()} Đồng)
                      </div>
                    )} */}

                    {/* UI mới tạm thời: backend sẽ nối API riêng sau */}
                    <div className="text-base sm:text-lg opacity-90 font-medium mb-1 break-words">
                      Chỉ tiêu:{' '}
                      {monthlyTargetApi !== null && monthlyTargetApi !== undefined
                        ? `${Number(monthlyTargetApi).toLocaleString('en-US')} `
                        : `${Number(MONTHLY_TARGET).toLocaleString('en-US')} `
                      }
                    </div>
                    {/* UI cũ — Thực đạt tạm chưa nối API
                    <div className="text-lg opacity-90 font-medium mb-3">
                      Thực đạt: -- Tr
                    </div>
                    */}
                    <div className="text-base sm:text-lg opacity-90 font-medium mb-1 break-words">
                      Thực đạt:{' '}
                      {monthlyActualApi !== null && monthlyActualApi !== undefined
                        ? `${Number(monthlyActualApi).toLocaleString('en-US')} `
                        : '—'}
                    </div>
                    <div className="text-base sm:text-lg opacity-90 font-medium mb-3 break-words">
                      Chưa duyệt:{' '}
                      {pendingApprovalApi !== null && pendingApprovalApi !== undefined
                        ? `${Number(pendingApprovalApi).toLocaleString('en-US')} `
                        : '—'}
                    </div>
                    {targetApiError && (
                      <div className="bg-yellow-500/20 border border-yellow-400/30 rounded-lg p-3 mb-3 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-yellow-200 mt-0.5 flex-shrink-0" />
                        <div className="text-xs text-yellow-100">
                          <div className="font-bold mb-1">Không lấy được dữ liệu từ DMS</div>
                          <div className="opacity-90">{NO_DATA_LABEL}</div>
                        </div>
                      </div>
                    )}

                    {(gapApi !== null ? gapApi : GAP) > 0 ? (
                      <div className="bg-white/10 rounded-xl p-3 sm:p-4 border border-white/20">
                        <div className="text-xs sm:text-sm opacity-80 uppercase font-bold mb-1">CÒN THIẾU</div>
                        <div className="text-2xl sm:text-3xl font-black break-words">
                          {gapApi !== null
                            ? Number(gapApi).toLocaleString('en-US')
                            : Number(GAP).toLocaleString('en-US')
                          }
                        </div>
                      </div>
                    ) : (
                      <div className="bg-white/10 rounded-xl p-3 sm:p-4 border border-white/20">
                        <div className="flex items-center gap-2 text-lg sm:text-xl font-bold"><CheckCircle2 /> Đã hoàn thành</div>
                      </div>
                    )}
                  </div>

                  {/* Cột 2: Hành động ngay (Run Rate) */}
                  <div className="col-span-1 lg:border-r lg:border-white/20 lg:pr-6 flex flex-col justify-center pb-4 lg:pb-0">
                    <div className="mb-4 sm:mb-6">
                      <div className="flex items-center gap-2 mb-2 opacity-90">
                        <Calendar className="w-5 h-5" />
                        <span className="text-xs sm:text-sm font-bold uppercase">Thời gian còn lại</span>
                      </div>
                      <div className="text-3xl sm:text-4xl font-black">
                        {remainingDaysApi !== null && remainingDaysApi !== undefined
                          ? remainingDaysApi
                          : REMAINING_DAYS
                        } <span className="text-base sm:text-lg font-normal">Ngày</span>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-2 opacity-90">
                        <Flame className="w-5 h-5" />
                        <span className="text-xs sm:text-sm font-bold uppercase">Nhiệm vụ hàng ngày (Target/Day)</span>
                      </div>
                      {(gapApi !== null ? gapApi : GAP) > 0 ? (
                        <div className="text-3xl sm:text-4xl font-black text-yellow-300 break-words">
                          {targetPerDayApi !== null && targetPerDayApi !== undefined
                            ? Number(targetPerDayApi).toLocaleString('en-US')
                            : Number(REQUIRED_DAILY).toLocaleString('en-US')
                          }
                        </div>
                      ) : (
                        <div className="text-3xl sm:text-4xl font-black">Duy trì</div>
                      )}
                    </div>
                  </div>

                  {/* Cột 3: Điểm nóng tổng hợp */}
                  <div className="col-span-1 flex flex-col justify-center gap-4">
                    <div className="bg-white/10 p-4 rounded-xl backdrop-blur-sm border border-white/20 flex justify-between items-center cursor-pointer hover:bg-white/20 transition-colors">
                      <div>
                        <div className="text-xs opacity-80 uppercase font-bold">NPP Nguy cơ (Kho/Số)</div>
                        <div className="text-3xl font-bold">
                          {shopCountApi !== null && shopCountApi !== undefined
                            ? shopCountApi
                            : (nppListApi?.length || 0)
                          }
                        </div>
                      </div>
                      <ChevronRight className="w-6 h-6 opacity-60" />
                    </div>
                    <div className="bg-white/10 p-4 rounded-xl backdrop-blur-sm border border-white/20 flex justify-between items-center cursor-pointer hover:bg-white/20 transition-colors">
                      <div>
                        <div className="text-xs opacity-80 uppercase font-bold">Nhân sự yếu kém</div>
                        <div className="text-3xl font-bold">
                          {/* Thẻ "Nhân sự yếu kém" = ĐÚNG số NV trong danh sách yếu kém bên phải
                              (staffListToRender) để 2 số luôn khớp. Trước đây thẻ hiện TONG_NV từ
                              get_nvbh_tonghop (tổng NV có chỉ tiêu) → lệch với list get_targer_nv.
                              Fallback get_targer_days (staffCountApi) khi list rỗng. */}
                          {staffListToRender.length > 0
                            ? staffListToRender.length
                            : staffCountApi !== null && staffCountApi !== undefined
                              ? staffCountApi
                              : (staffListApi?.length || 0)}
                        </div>
                      </div>
                      <ChevronRight className="w-6 h-6 opacity-60" />
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. KHU VỰC ĐIỂM NÓNG - AI CẦN XỬ LÝ (ACTIONABLE HOTSPOTS) */}
              {/* class cũ: "grid grid-cols-2 gap-6" */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                {/* CỘT TRÁI: 3 nhóm NPP điểm nóng (stack dọc) */}
                <div ref={hotspotLeftRef} className="flex flex-col gap-4">
                  {[
                    { key: 'urgent_npp', title: 'Nhóm NPP Khẩn Cấp', subtitle: 'DS thấp & Tồn kho thấp', headerBg: 'bg-rose-50', headerText: 'text-rose-800', borderBtn: 'border-rose-200 text-rose-700 hover:bg-rose-100', icon: <Package className="w-5 h-5" />, list: nppGroups.urgent, btnClass: 'bg-rose-600 text-white border-rose-600 hover:bg-rose-700' },
                    { key: 'low_perf_npp', title: 'Nhóm NPP Hiệu suất thấp', subtitle: 'DS thấp & Tồn kho cao', headerBg: 'bg-orange-50', headerText: 'text-orange-800', borderBtn: 'border-orange-200 text-orange-700 hover:bg-orange-100', icon: <Package className="w-5 h-5" />, list: nppGroups.lowPerf, btnClass: 'bg-orange-600 text-white border-orange-600 hover:bg-orange-700' },
                    { key: 'stock_risk_npp', title: 'Nhóm NPP nguy cơ cạn hàng', subtitle: 'Tồn kho thấp', headerBg: 'bg-red-50', headerText: 'text-red-800', borderBtn: 'border-red-200 text-red-700 hover:bg-red-100', icon: <Package className="w-5 h-5" />, list: nppGroups.stockRisk, btnClass: 'bg-red-600 text-white border-red-600 hover:bg-red-700' },
                    { key: 'low_ds_npp', title: 'Nhóm NPP DS thấp', subtitle: 'DS thấp (<70%)', headerBg: 'bg-amber-50', headerText: 'text-amber-800', borderBtn: 'border-amber-200 text-amber-700 hover:bg-amber-100', icon: <Package className="w-5 h-5" />, list: nppGroups.lowDs, btnClass: 'bg-amber-600 text-white border-amber-600 hover:bg-amber-700' },
                  ].map((grp) => (
                    <div key={grp.key} className={`bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col ${expandedPanel === grp.key ? 'fixed inset-4 z-50 h-[calc(100vh-2rem)]' : (expandedPanel ? 'hidden' : 'max-h-[360px]')}`}>
                      <div className={`p-3 border-b border-slate-100 ${grp.headerBg} flex justify-between items-center`}>
                        <div>
                          <h3 className={`font-bold flex items-center gap-2 ${grp.headerText}`}>
                            {grp.icon} {grp.title} ({grp.list.length})
                          </h3>
                          <p className="text-[11px] text-slate-500 ml-7">{grp.subtitle}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => expandedPanel === grp.key ? closePanelFocus() : openPanelFocus(grp.key)}
                          className={`p-2 rounded-lg border bg-white transition-colors ${grp.borderBtn}`}
                          title={expandedPanel === grp.key ? 'Đóng xem riêng' : 'Mở rộng xem riêng'}
                        >
                          {expandedPanel === grp.key ? <X className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                        </button>
                      </div>
                      <div className="flex-1 overflow-y-auto p-2 grid grid-cols-1 sm:grid-cols-2 gap-2 content-start">
                        {grp.list.length === 0 ? (
                          <div className="col-span-full flex flex-col items-center justify-center h-32 p-4 text-center">
                            <p className="text-xs text-slate-400">Không có NPP nào thuộc nhóm này.</p>
                          </div>
                        ) : (
                          grp.list.map((npp, idx) => (
                            <div key={idx} className="bg-white border border-slate-200 p-2.5 rounded-lg shadow-sm hover:shadow-md transition-shadow group">
                              {/* Hàng 1: Tên NPP + "Xử lý ngay" + tên người phụ trách (compact, đẩy về trái) */}
                              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                <span className="font-bold text-slate-800 text-sm">{npp.name}</span>
                                <span className="text-[9px] text-slate-400 uppercase font-bold">Xử lý ngay</span>
                                <span className="font-bold text-blue-600 text-xs">{npp.owner}</span>
                                {npp.region && <span className="text-[10px] text-slate-400 ml-auto">{npp.region}</span>}
                              </div>
                              {/* Hàng 2: badges */}
                              <div className="flex flex-wrap gap-1.5 mb-2">
                                {(npp.progress || 0) < 70 && <span className="text-[10px] font-bold bg-rose-100 text-rose-600 px-2 py-0.5 rounded border border-rose-200">DS thấp: {npp.progress}%</span>}
                                {typeof npp.stock === 'number' && npp.stock > 45 && <span className="text-[10px] font-bold bg-orange-100 text-orange-600 px-2 py-0.5 rounded border border-orange-200">Tồn cao: {npp.stock} ngày</span>}
                                {typeof npp.stock === 'number' && npp.stock > 0 && npp.stock < 15 && <span className="text-[10px] font-bold bg-red-100 text-red-600 px-2 py-0.5 rounded border border-red-200">Sắp đứt: {npp.stock} ngày</span>}
                                {typeof npp.stock === 'number' && npp.stock === 0 && <span className="text-[10px] font-bold bg-red-100 text-red-600 px-2 py-0.5 rounded border border-red-200">Hết hàng</span>}
                              </div>
                              {/* Hàng 3: 2 nút Gọi — full-width chia đôi để mobile tap dễ */}
                              <div className="grid grid-cols-2 gap-1.5">
                                <CallButton phone={npp.phone} label="Gọi NPP" className="w-full justify-center px-2 py-1.5 bg-slate-50 border-slate-200 text-slate-700 text-[11px]" />
                                <CallButton
                                  phone={npp.ownerPhone}
                                  label={npp.owner ? `Gọi ${npp.owner.split(' ').slice(-2).join(' ')}` : 'Gọi GS/ASM'}
                                  className={`w-full justify-center px-2 py-1.5 text-[11px] ${grp.btnClass}`}
                                />
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* CỘT PHẢI: NHÂN SỰ YẾU KÉM — height bằng ResizeObserver từ cột trái (hotspotLeftHeight)
                    áp lên ở lg+. Mobile dùng h-[360px]. Content cuộn nội bộ qua overflow-y-auto bên trong. */}
                <div
                  className={`bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col ${expandedPanel === 'weak_staff' ? 'fixed inset-4 z-50 h-[calc(100vh-2rem)]' : (expandedPanel ? 'hidden' : (isLgUp && hotspotLeftHeight ? '' : 'h-[360px]'))}`}
                  style={expandedPanel !== 'weak_staff' && !expandedPanel && isLgUp && hotspotLeftHeight ? { height: hotspotLeftHeight } : undefined}
                >
                  <div className="p-4 border-b border-slate-100 bg-orange-50 flex justify-between items-center">
                    <h3 className="font-bold text-orange-800 flex items-center gap-2">
                      <Users className="w-5 h-5" /> Nhân Sự Yếu Kém ({staffListToRender.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => expandedPanel === 'weak_staff' ? closePanelFocus() : openPanelFocus('weak_staff')}
                      className="p-2 rounded-lg border border-orange-200 bg-white text-orange-700 hover:bg-orange-100 transition-colors"
                      title={expandedPanel === 'weak_staff' ? 'Đóng xem riêng' : 'Mở rộng xem riêng'}
                    >
                      {expandedPanel === 'weak_staff' ? <X className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto p-2 grid grid-cols-1 sm:grid-cols-2 gap-2 content-start">
                    {staffListToRender.length === 0 ? (
                      <div className="col-span-full flex flex-col items-center justify-center h-full p-8 text-center">
                        <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mb-4">
                          <Lock className="w-8 h-8 text-blue-600" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-700 mb-2">Không có dữ liệu</h3>
                        <p className="text-sm text-slate-500">{NO_DATA_LABEL}</p>
                      </div>
                    ) : (
                      staffListToRender.map((staff, idx) => (
                        <div key={idx} className="bg-white border border-slate-200 p-2.5 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                          {/* Hàng 1: avatar + tên + GSBH phụ trách */}
                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 text-xs shrink-0">{(staff.name || staff.code || '?').charAt(0)}</div>
                            <span className="font-bold text-slate-800 text-sm">{staff.name || staff.code || 'N/A'}</span>
                            {staff.code && <span className="text-[10px] text-slate-400">{staff.code}</span>}
                            {staff.supName && (
                              <span className="ml-auto flex items-center gap-1 text-[10px] text-slate-400">
                                <span className="uppercase font-bold">GSBH</span>
                                <span className="font-bold text-blue-600 text-xs">{staff.supName}</span>
                              </span>
                            )}
                          </div>
                          {/* Hàng 2: 2 chỉ số (bỏ ASO theo user request) */}
                          <div className="grid grid-cols-2 gap-1.5 mb-2 bg-slate-50 px-2 py-1.5 rounded">
                            <div className="text-center">
                              <div className="text-[9px] text-slate-400">Tiến độ</div>
                              <div className={`text-xs font-bold ${(staff.progress || 0) < 60 ? 'text-rose-600' : 'text-slate-700'}`}>{staff.progress || 0}%</div>
                            </div>
                            <div className="text-center border-l border-slate-200">
                              <div className="text-[9px] text-slate-400">Viếng thăm</div>
                              <div className="text-xs font-bold text-slate-700">{staff.visits || '-'}</div>
                            </div>
                          </div>
                          {/* Hàng 3: 2 nút full-width chia đôi (mobile tap dễ) */}
                          <div className="grid grid-cols-2 gap-1.5">
                            <CallButton phone={staff.phone} label="Gọi NV" className="w-full justify-center px-2 py-1.5 bg-white border border-slate-200 text-slate-600 text-[11px]" />
                            {staff.supName && (
                              <CallButton
                                phone={staff.supPhone}
                                label={`Đôn đốc ${staff.supName.split(' ').pop()}`}
                                className="w-full justify-center px-2 py-1.5 bg-orange-100 text-orange-700 border-orange-200 hover:bg-orange-200 text-[11px]"
                              />
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* 3. BIỂU ĐỒ TREND SẢN PHẨM TRỌNG TÂM */}
              {productTrendApi && productTrendApi.length > 0 && (
                <div className={`bg-white rounded-xl border border-slate-200 shadow-sm p-4 ${expandedPanel === 'product_trend' ? 'fixed inset-4 z-50 h-[calc(100vh-2rem)]' : (expandedPanel ? 'hidden' : '')}`}>
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h3 className="font-bold text-slate-700 flex items-center gap-2"><Target className="w-5 h-5 text-blue-600" /> Diễn biến sản phẩm trọng tâm </h3>
                    <button
                      type="button"
                      onClick={() => expandedPanel === 'product_trend' ? closePanelFocus() : openPanelFocus('product_trend')}
                      className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
                      title={expandedPanel === 'product_trend' ? 'Đóng xem riêng' : 'Mở rộng xem riêng'}
                    >
                      {expandedPanel === 'product_trend' ? <X className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className={expandedPanel === 'product_trend' ? 'h-[calc(100%-4rem)]' : 'h-48'}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={productTrendApi} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis
                          dataKey="fullDate"
                          tickFormatter={(val) => val ? val.split('/').slice(0, 2).join('/') : ''}
                          tick={{ fontSize: 10 }}
                          interval="preserveStartEnd"
                        />
                        <YAxis hide />
                        <Tooltip
                          formatter={(value) => new Intl.NumberFormat('vi-VN').format(value)}
                          labelFormatter={(label) => `Ngày ${label}`}
                          contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        />
                        <Area name="Thực hiện" type="monotone" dataKey="actual" stroke="#f43f5e" fillOpacity={1} fill="url(#colorActual)" />
                        <Line name="Mục tiêu" type="monotone" dataKey="target" stroke="#10b981" strokeDasharray="5 5" dot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

            </div>
  );
}
